import { Injectable } from '@nestjs/common';
import { emptyPersonalInfo } from '@resume-builder/core';

import { Prisma } from '../generated/prisma/client.ts';
import { PrismaService } from '../prisma/prisma.service.ts';
import { EmailTakenError } from './email-taken.error.ts';
import type { NewUser, User } from './user.ts';
import { UsersRepository } from './users.repository.ts';

/** Prisma's error code for a unique constraint violation. */
const UNIQUE_VIOLATION = 'P2002';

const USER_FIELDS = { id: true, email: true, passwordHash: true } as const;

@Injectable()
export class PrismaUsersRepository extends UsersRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  findByEmail(email: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { email }, select: USER_FIELDS });
  }

  findById(id: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { id }, select: USER_FIELDS });
  }

  async create({ email, passwordHash }: NewUser): Promise<User> {
    try {
      return await this.prisma.user.create({
        data: { email, passwordHash, profile: { create: { personal: emptyPersonalInfo() } } },
        select: USER_FIELDS,
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === UNIQUE_VIOLATION
      ) {
        throw new EmailTakenError();
      }
      throw error;
    }
  }
}
