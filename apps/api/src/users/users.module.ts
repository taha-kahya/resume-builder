import { Module } from '@nestjs/common';

import { PrismaUsersRepository } from './prisma-users.repository.ts';
import { UsersRepository } from './users.repository.ts';
import { UsersService } from './users.service.ts';

@Module({
  providers: [UsersService, { provide: UsersRepository, useClass: PrismaUsersRepository }],
  exports: [UsersService],
})
export class UsersModule {}
