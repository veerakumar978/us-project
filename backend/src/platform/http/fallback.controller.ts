import { All, Controller, Module, Req } from '@nestjs/common';
import type { Request } from 'express';
import { AppError } from '../errors/app-error.js';
import { SignedIn } from '../security/access.js';

interface RouterLayer {
  route?: { path: string };
  /** False, or an object describing the match. */
  match(path: string): false | object;
}

/** Answers addresses that no other endpoint handles. Visitors learn only that sign-in is needed. */
@Controller()
class FallbackController {
  @All('*path')
  @SignedIn()
  unknown(@Req() request: Request): never {
    const { stack } = request.app.router as unknown as { stack: RouterLayer[] };
    const known = stack.some(
      (layer) =>
        layer.route && !layer.route.path.includes('*') && layer.match(request.path) !== false,
    );
    if (known) {
      throw new AppError(405, 'METHOD_NOT_ALLOWED', 'This action is not supported here.');
    }
    throw AppError.notFound();
  }
}

/** Must be the last imported module, so that real endpoints are tried first. */
@Module({ controllers: [FallbackController] })
export class FallbackModule {}
