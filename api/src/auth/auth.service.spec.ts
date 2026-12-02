import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;

  const prisma = {
    user: {
      findUnique: jest.fn(),
      create: jest.fn(),
    },
  };

  const jwt = {
    signAsync: jest.fn(),
  };

  const existingUser = {
    id: 1,
    email: 'morris@example.com',
    password: 'hashed-password',
    name: 'Morris',
    role: 'PATRON',
    createdAt: new Date(),
  };

  beforeEach(() => {
    jest.clearAllMocks();

    service = new AuthService(
      prisma as unknown as PrismaService,
      jwt as unknown as JwtService,
    );
  });

  describe('register', () => {
    it('should register a user with a normalised email and hashed password', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      prisma.user.create.mockImplementation(async ({ data }) => ({
        id: 1,
        email: data.email,
        name: data.name,
        role: 'PATRON',
        createdAt: new Date(),
      }));

      const result = await service.register({
        email: '  MORRIS@EXAMPLE.COM  ',
        password: 'password123',
        name: 'Morris',
      });

      expect(prisma.user.findUnique).toHaveBeenCalledWith({
        where: { email: 'morris@example.com' },
      });

      expect(prisma.user.create).toHaveBeenCalledTimes(1);

      const createCall = prisma.user.create.mock.calls[0][0];

      expect(createCall.data.email).toBe('morris@example.com');
      expect(createCall.data.name).toBe('Morris');
      expect(createCall.data.password).not.toBe('password123');

      expect(
        await bcrypt.compare('password123', createCall.data.password),
      ).toBe(true);

      expect(result.email).toBe('morris@example.com');
      expect(result.role).toBe('PATRON');
    });

    it('should reject registration when the email already exists', async () => {
      prisma.user.findUnique.mockResolvedValue(existingUser);

      await expect(
        service.register({
          email: 'morris@example.com',
          password: 'password123',
        }),
      ).rejects.toThrow(ConflictException);

      expect(prisma.user.create).not.toHaveBeenCalled();
    });
  });

  describe('login', () => {
    it('should return an access token and user details for valid credentials', async () => {
      const hashedPassword = await bcrypt.hash('password123', 10);

      prisma.user.findUnique.mockResolvedValue({
        ...existingUser,
        password: hashedPassword,
      });

      jwt.signAsync.mockResolvedValue('test-access-token');

      const result = await service.login({
        email: '  MORRIS@EXAMPLE.COM  ',
        password: 'password123',
      });

      expect(prisma.user.findUnique).toHaveBeenCalledWith({
        where: { email: 'morris@example.com' },
      });

      expect(jwt.signAsync).toHaveBeenCalledWith({
        sub: existingUser.id,
        email: existingUser.email,
        role: existingUser.role,
      });

      expect(result).toEqual({
        access_token: 'test-access-token',
        user: {
          id: existingUser.id,
          email: existingUser.email,
          name: existingUser.name,
          role: existingUser.role,
        },
      });
    });

    it('should reject login when the password is incorrect', async () => {
      const hashedPassword = await bcrypt.hash('correct-password', 10);

      prisma.user.findUnique.mockResolvedValue({
        ...existingUser,
        password: hashedPassword,
      });

      await expect(
        service.login({
          email: 'morris@example.com',
          password: 'wrong-password',
        }),
      ).rejects.toThrow(UnauthorizedException);

      expect(jwt.signAsync).not.toHaveBeenCalled();
    });

    it('should reject login when the email does not exist', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      await expect(
        service.login({
          email: 'unknown@example.com',
          password: 'password123',
        }),
      ).rejects.toThrow(UnauthorizedException);

      expect(jwt.signAsync).not.toHaveBeenCalled();
    });
  });
});
