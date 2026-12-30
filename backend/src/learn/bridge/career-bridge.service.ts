import { Inject, Injectable } from '@nestjs/common';
import { DATABASE, type Database } from '../../platform/index.js';

/**
 * Learner-controlled Career Bridge settings & read-only portfolio summary.
 * Does NOT modify career/connect/freelancing schemas directly.
 */
@Injectable()
export class CareerBridgeService {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  async getPortfolioAndSettings(userId: string) {
    const [setting, courses, projects, certs, badges] = await Promise.all([
      this.db
        .selectFrom('learn.career_bridge_setting')
        .selectAll()
        .where('user_id', '=', userId)
        .executeTakeFirst(),
      this.db
        .selectFrom('learn.course_enrolment as e')
        .innerJoin('learn.course as c', 'c.id', 'e.course_id')
        .select(['c.id', 'c.title', 'c.difficulty', 'e.completed_at'])
        .where('e.user_id', '=', userId)
        .where('e.status', '=', 'COMPLETED')
        .execute(),
      this.db
        .selectFrom('learn.project_enrolment as e')
        .innerJoin('learn.project as p', 'p.id', 'e.project_id')
        .select(['p.id', 'p.title', 'p.difficulty', 'e.completed_at', 'e.is_public_showcase'])
        .where('e.user_id', '=', userId)
        .where('e.status', '=', 'COMPLETED')
        .execute(),
      this.db
        .selectFrom('learn.certificate')
        .select(['certificate_code', 'certificate_type', 'title', 'status', 'issued_at'])
        .where('user_id', '=', userId)
        .where('status', '=', 'ACTIVE')
        .execute(),
      this.db
        .selectFrom('learn.user_achievement as ua')
        .innerJoin('learn.achievement_badge as b', 'b.id', 'ua.badge_id')
        .select(['b.slug', 'b.name', 'ua.awarded_at'])
        .where('ua.user_id', '=', userId)
        .execute(),
    ]);

    return {
      settings: {
        shareCourses: setting?.share_courses ?? false,
        shareProjects: setting?.share_projects ?? false,
        shareAssessments: setting?.share_assessments ?? false,
        shareCertificates: setting?.share_certificates ?? true,
        shareBadges: setting?.share_badges ?? true,
        publicPortfolioEnabled: setting?.public_portfolio_enabled ?? false,
      },
      summary: {
        completedCourses: courses.map((c) => ({
          id: c.id,
          title: c.title,
          difficulty: c.difficulty,
          completedAt: c.completed_at,
        })),
        completedProjects: projects.map((p) => ({
          id: p.id,
          title: p.title,
          difficulty: p.difficulty,
          completedAt: p.completed_at,
          isPublicShowcase: p.is_public_showcase,
        })),
        activeCertificates: certs.map((c) => ({
          certificateCode: c.certificate_code,
          certificateType: c.certificate_type,
          title: c.title,
          issuedAt: c.issued_at,
        })),
        badges: badges.map((b) => ({
          slug: b.slug,
          name: b.name,
          awardedAt: b.awarded_at,
        })),
      },
      integrationNote:
        'Live push into U CAREER / U CONNECT / U FREELANCING activates via approved cross-module API contracts. Your visibility preferences are persisted securely here.',
    };
  }

  async updateSettings(
    userId: string,
    input: {
      shareCourses: boolean;
      shareProjects: boolean;
      shareAssessments: boolean;
      shareCertificates: boolean;
      shareBadges: boolean;
      publicPortfolioEnabled: boolean;
    },
  ) {
    await this.db
      .insertInto('learn.career_bridge_setting')
      .values({
        user_id: userId,
        share_courses: input.shareCourses,
        share_projects: input.shareProjects,
        share_assessments: input.shareAssessments,
        share_certificates: input.shareCertificates,
        share_badges: input.shareBadges,
        public_portfolio_enabled: input.publicPortfolioEnabled,
        updated_at: new Date(),
      })
      .onConflict((oc) =>
        oc.column('user_id').doUpdateSet({
          share_courses: input.shareCourses,
          share_projects: input.shareProjects,
          share_assessments: input.shareAssessments,
          share_certificates: input.shareCertificates,
          share_badges: input.shareBadges,
          public_portfolio_enabled: input.publicPortfolioEnabled,
          updated_at: new Date(),
        }),
      )
      .execute();

    return { saved: true };
  }
}
