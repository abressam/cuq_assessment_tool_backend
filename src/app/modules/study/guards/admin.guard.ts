import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import type { Request } from 'express';
import { User } from '@app/modules/user/models/user.model';

type AuthenticatedRequest = Request & { userId: number };

@Injectable()
export class AdminGuard implements CanActivate {
  constructor(
    @InjectModel(User)
    private readonly userModel: typeof User,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request =
      context.switchToHttp().getRequest<AuthenticatedRequest>();
    const user = await this.userModel.findByPk(request.userId, {
      attributes: ['id', 'isAdmin'],
    });
    if (!user?.isAdmin) {
      throw new ForbiddenException('Administrator access required');
    }
    return true;
  }
}
