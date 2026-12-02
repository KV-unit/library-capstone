import { ConflictException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { GenresService, slugify } from './genres.service';
import { Prisma } from '@prisma/client';

describe('GenresService', () => {
  const prisma = {
    genre: {
      create: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
  };

  const service = new GenresService(prisma as unknown as PrismaService);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('slugify', () => {
    it('converts genre names into URL-friendly slugs', () => {
      expect(slugify('Science Fiction')).toBe('science-fiction');
      expect(slugify('Arts & Culture')).toBe('arts-and-culture');
    });
  });

  describe('create', () => {
    it('creates a genre and generates its slug when omitted', async () => {
      prisma.genre.create.mockResolvedValue({
        id: 1,
        name: 'Science Fiction',
        slug: 'science-fiction',
      });

      await service.create({ name: 'Science Fiction' });

      expect(prisma.genre.create).toHaveBeenCalledWith({
        data: {
          name: 'Science Fiction',
          slug: 'science-fiction',
          description: undefined,
        },
      });
    });

    it('uses a supplied slug', async () => {
      prisma.genre.create.mockResolvedValue({ id: 1 });

      await service.create({
        name: 'Science Fiction',
        slug: 'scifi',
      });

      expect(prisma.genre.create).toHaveBeenCalledWith({
        data: expect.objectContaining({ slug: 'scifi' }),
      });
    });

    it('converts duplicate genre errors into ConflictException', async () => {
      prisma.genre.create.mockRejectedValue(
        new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
          code: 'P2002',
          clientVersion: '6.19.3',
        }),
      );

      await expect(
        service.create({ name: 'Science Fiction' }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('findAll', () => {
    it('returns genres alphabetically with book counts', async () => {
      prisma.genre.findMany.mockResolvedValue([]);

      await service.findAll();

      expect(prisma.genre.findMany).toHaveBeenCalledWith({
        orderBy: { name: 'asc' },
        include: { _count: { select: { books: true } } },
      });
    });
  });

  describe('findOne', () => {
    it('returns a genre with its books', async () => {
      prisma.genre.findUnique.mockResolvedValue({
        id: 1,
        name: 'Fantasy',
        books: [],
      });

      await service.findOne(1);

      expect(prisma.genre.findUnique).toHaveBeenCalledWith({
        where: { id: 1 },
        include: { books: { orderBy: { title: 'asc' } } },
      });
    });

    it('throws NotFoundException when the genre does not exist', async () => {
      prisma.genre.findUnique.mockResolvedValue(null);

      await expect(service.findOne(999)).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('updates an existing genre', async () => {
      prisma.genre.findUnique.mockResolvedValue({ id: 1 });
      prisma.genre.update.mockResolvedValue({ id: 1, name: 'Updated Fantasy' });

      await service.update(1, { name: 'Updated Fantasy' });

      expect(prisma.genre.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: { name: 'Updated Fantasy' },
      });
    });

    it('throws NotFoundException when updating a missing genre', async () => {
      prisma.genre.findUnique.mockResolvedValue(null);

      await expect(
        service.update(999, { name: 'Updated Fantasy' }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('remove', () => {
    it('deletes an existing genre', async () => {
      prisma.genre.findUnique.mockResolvedValue({ id: 1 });
      prisma.genre.delete.mockResolvedValue({ id: 1 });

      await service.remove(1);

      expect(prisma.genre.delete).toHaveBeenCalledWith({
        where: { id: 1 },
      });
    });

    it('throws ConflictException when a genre still has books', async () => {
      prisma.genre.findUnique.mockResolvedValue({ id: 1 });

      prisma.genre.delete.mockRejectedValue(
        new Prisma.PrismaClientKnownRequestError(
          'Foreign key constraint failed',
          {
            code: 'P2003',
            clientVersion: '6.19.3',
          },
        ),
      );

      await expect(service.remove(1)).rejects.toThrow(ConflictException);
    });
  });
});
