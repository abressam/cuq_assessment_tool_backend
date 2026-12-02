import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { User } from '@app/modules/user/models/user.model';
import { AdminGuard } from './admin.guard';

describe('AdminGuard', () => {
  const context = {
    switchToHttp: () => ({
      getRequest: () => ({ userId: 7 }),
    }),
  } as ExecutionContext;

  it('rejects users without administrator privileges', async () => {
    const userModel = {
      findByPk: jest.fn().mockResolvedValue({ isAdmin: false }),
    } as unknown as typeof User;
    const guard = new AdminGuard(userModel);

    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it('allows administrators', async () => {
    const userModel = {
      findByPk: jest.fn().mockResolvedValue({ isAdmin: true }),
    } as unknown as typeof User;
    const guard = new AdminGuard(userModel);

    await expect(guard.canActivate(context)).resolves.toBe(true);
  });
});
