import { randomBytes } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import { AppError, DATABASE, type Database, recordAudit } from '../../platform/index.js';

export type CertificateType =
  'COURSE_COMPLETION' | 'ASSESSMENT_PASS' | 'PROJECT_COMPLETION' | 'PATH_COMPLETION';

const INTERNAL_DISCLAIMER =
  'Internal NOVA5 U LEARN completion record. Not a government-recognised or externally accredited academic qualification.';

function generateCertificateCode(): string {
  const year = new Date().getUTCFullYear();
  const suffix = randomBytes(3).toString('hex').toUpperCase();
  return `UL-${year}-${suffix}`;
}

@Injectable()
export class CertifyService {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  async issueCertificate(input: {
    userId: string;
    certificateType: CertificateType;
    sourceId: string;
    title: string;
    criteriaSummary: string;
    badgeSlug?: string;
    traceId: string;
  }) {
    const existing = await this.db
      .selectFrom('learn.certificate')
      .selectAll()
      .where('user_id', '=', input.userId)
      .where('certificate_type', '=', input.certificateType)
      .where('source_id', '=', input.sourceId)
      .executeTakeFirst();

    let cert = existing;
    if (!cert) {
      const tpl = await this.db
        .selectFrom('learn.certificate_template')
        .select('id')
        .where('is_default', '=', true)
        .executeTakeFirst();

      cert = await this.db
        .insertInto('learn.certificate')
        .values({
          certificate_code: generateCertificateCode(),
          user_id: input.userId,
          template_id: tpl?.id ?? null,
          certificate_type: input.certificateType,
          source_id: input.sourceId,
          title: input.title,
          criteria_summary: input.criteriaSummary,
          issuing_organisation: 'NOVA5 U LEARN',
          status: 'ACTIVE',
        })
        .returningAll()
        .executeTakeFirstOrThrow();

      await recordAudit(this.db, {
        actorId: input.userId,
        action: 'LEARN_CERTIFICATE_ISSUED',
        detail: input.certificateType,
        traceId: input.traceId,
      });

      await this.db
        .insertInto('platform.notification')
        .values({
          user_id: input.userId,
          category: 'SYSTEM',
          title: 'Certificate issued',
          body: `Your completion record "${input.title}" (${cert.certificate_code}) is ready in My Certificates.`,
          link_path: '/learn/certificates',
        })
        .execute();
    }

    if (input.badgeSlug) {
      await this.awardBadge(input.userId, input.badgeSlug, cert.certificate_code);
    }

    return cert;
  }

  async awardBadge(userId: string, badgeSlug: string, sourceReference: string | null) {
    const badge = await this.db
      .selectFrom('learn.achievement_badge')
      .select(['id'])
      .where('slug', '=', badgeSlug)
      .executeTakeFirst();
    if (!badge) return;

    await this.db
      .insertInto('learn.user_achievement')
      .values({
        user_id: userId,
        badge_id: badge.id,
        source_reference: sourceReference,
      })
      .onConflict((oc) => oc.columns(['user_id', 'badge_id']).doNothing())
      .execute();
  }

  async listMyCertificatesAndBadges(userId: string) {
    const [certs, badges, allBadges] = await Promise.all([
      this.db
        .selectFrom('learn.certificate as c')
        .leftJoin('learn.certificate_template as t', 't.id', 'c.template_id')
        .select([
          'c.id',
          'c.certificate_code',
          'c.certificate_type',
          'c.source_id',
          'c.title',
          'c.criteria_summary',
          'c.issuing_organisation',
          'c.status',
          'c.revocation_reason',
          'c.issued_at',
          't.disclaimer',
        ])
        .where('c.user_id', '=', userId)
        .orderBy('c.issued_at', 'desc')
        .execute(),
      this.db
        .selectFrom('learn.user_achievement as ua')
        .innerJoin('learn.achievement_badge as b', 'b.id', 'ua.badge_id')
        .select([
          'b.slug',
          'b.name',
          'b.description',
          'b.icon_name',
          'b.criteria_rule',
          'ua.source_reference',
          'ua.awarded_at',
        ])
        .where('ua.user_id', '=', userId)
        .orderBy('ua.awarded_at', 'desc')
        .execute(),
      this.db.selectFrom('learn.achievement_badge').selectAll().orderBy('name', 'asc').execute(),
    ]);

    return {
      certificates: certs.map((c) => ({
        id: c.id,
        certificateCode: c.certificate_code,
        certificateType: c.certificate_type,
        sourceId: c.source_id,
        title: c.title,
        criteriaSummary: c.criteria_summary,
        issuingOrganisation: c.issuing_organisation,
        status: c.status,
        revocationReason: c.revocation_reason,
        issuedAt: c.issued_at,
        disclaimer: c.disclaimer ?? INTERNAL_DISCLAIMER,
      })),
      badges: badges.map((b) => ({
        slug: b.slug,
        name: b.name,
        description: b.description,
        iconName: b.icon_name,
        criteriaRule: b.criteria_rule,
        sourceReference: b.source_reference,
        awardedAt: b.awarded_at,
      })),
      availableBadges: allBadges.map((b) => ({
        slug: b.slug,
        name: b.name,
        description: b.description,
        iconName: b.icon_name,
        criteriaRule: b.criteria_rule,
      })),
    };
  }

  /** Public, minimal non-private certificate verification endpoint. */
  async verifyPublic(rawCode: string) {
    const code = rawCode.trim().toUpperCase().slice(0, 40);
    const cert = await this.db
      .selectFrom('learn.certificate as c')
      .leftJoin('identity.user_profile as p', 'p.user_id', 'c.user_id')
      .leftJoin('learn.certificate_template as t', 't.id', 'c.template_id')
      .select([
        'c.id',
        'c.certificate_code',
        'c.certificate_type',
        'c.title',
        'c.criteria_summary',
        'c.issuing_organisation',
        'c.status',
        'c.revocation_reason',
        'c.issued_at',
        'p.display_name',
        't.disclaimer',
      ])
      .where('c.certificate_code', '=', code)
      .executeTakeFirst();

    const outcome = !cert ? 'NOT_FOUND' : cert.status === 'REVOKED' ? 'REVOKED' : 'VALID';

    await this.db
      .insertInto('learn.certificate_verification')
      .values({
        certificate_code: code,
        certificate_id: cert?.id ?? null,
        outcome,
      })
      .execute();

    if (!cert) {
      return {
        outcome,
        certificateCode: code,
        message: 'No certificate record matched that verification code.',
      };
    }

    return {
      outcome,
      certificateCode: cert.certificate_code,
      learnerName: cert.display_name ?? 'U LEARN Learner',
      title: cert.title,
      certificateType: cert.certificate_type,
      criteriaSummary: cert.criteria_summary,
      issuingOrganisation: cert.issuing_organisation,
      status: cert.status,
      revocationReason: cert.revocation_reason,
      issuedAt: cert.issued_at,
      disclaimer: cert.disclaimer ?? INTERNAL_DISCLAIMER,
    };
  }

  async claimCourseCertificate(userId: string, courseId: string, traceId: string) {
    const enrolment = await this.db
      .selectFrom('learn.course_enrolment as e')
      .innerJoin('learn.course as c', 'c.id', 'e.course_id')
      .select(['e.id', 'e.status', 'c.id as course_id', 'c.title', 'c.certificate_enabled'])
      .where('e.user_id', '=', userId)
      .where('e.course_id', '=', courseId)
      .executeTakeFirst();

    if (!enrolment) throw AppError.notFound();
    if (enrolment.status !== 'COMPLETED') {
      throw new AppError(
        409,
        'CONFLICT',
        'Complete all required lessons before claiming a certificate.',
      );
    }
    if (!enrolment.certificate_enabled) {
      throw new AppError(409, 'CONFLICT', 'This course does not issue a completion certificate.');
    }

    return this.issueCertificate({
      userId,
      certificateType: 'COURSE_COMPLETION',
      sourceId: enrolment.course_id,
      title: enrolment.title,
      criteriaSummary: 'Completed all required lessons in the published course curriculum.',
      badgeSlug: 'first-course-complete',
      traceId,
    });
  }

  async adminListCertificates() {
    const rows = await this.db
      .selectFrom('learn.certificate as c')
      .leftJoin('identity.user_profile as p', 'p.user_id', 'c.user_id')
      .select([
        'c.id',
        'c.certificate_code',
        'c.certificate_type',
        'c.title',
        'c.status',
        'c.revocation_reason',
        'c.issued_at',
        'p.display_name',
      ])
      .orderBy('c.issued_at', 'desc')
      .limit(100)
      .execute();

    return {
      items: rows.map((r) => ({
        id: r.id,
        certificateCode: r.certificate_code,
        certificateType: r.certificate_type,
        title: r.title,
        learnerName: r.display_name ?? 'Learner',
        status: r.status,
        revocationReason: r.revocation_reason,
        issuedAt: r.issued_at,
      })),
    };
  }

  async adminRevokeCertificate(adminId: string, certId: string, reason: string, traceId: string) {
    const cert = await this.db
      .selectFrom('learn.certificate')
      .select(['id', 'user_id', 'certificate_code', 'status'])
      .where('id', '=', certId)
      .executeTakeFirst();
    if (!cert) throw AppError.notFound();
    if (cert.status === 'REVOKED')
      throw new AppError(409, 'CONFLICT', 'Certificate is already revoked.');

    await this.db
      .updateTable('learn.certificate')
      .set({
        status: 'REVOKED',
        revocation_reason: reason,
        revoked_by: adminId,
        revoked_at: new Date(),
      })
      .where('id', '=', certId)
      .execute();

    await recordAudit(this.db, {
      actorId: adminId,
      action: 'LEARN_CERTIFICATE_REVOKED',
      detail: cert.certificate_code,
      traceId,
    });

    return { id: certId, status: 'REVOKED' };
  }
}
