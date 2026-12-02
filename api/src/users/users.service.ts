import { Injectable, NotFoundException } from '@nestjs/common';
import { BookingStatus, BorrowStatus } from '@prisma/client';
import { FINE_PER_DAY } from '../borrow-requests/borrow-requests.service';
import { calculateFine } from '../borrow-requests/fine-calculator';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  // `select` leaves the password hash out of the result.
  async findProfile(id: number) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: { id: true, email: true, name: true, role: true, createdAt: true },
    });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  // GET /users/me/summary: the numbers for the patron dashboard.
  //  - openRequests:     requests waiting for a librarian (PENDING)
  //  - borrowedNow:      books the patron has at the moment (APPROVED, not yet returned)
  //  - overdue:          borrowedNow books that are past their due date
  //  - totalFines:       fines already charged on returned books, plus the fine building up on overdue books today
  //  - upcomingBookings: confirmed space bookings from today onwards
  async summary(userId: number, now: Date = new Date()) {
    const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));

    const [openRequests, borrowed, charged, upcomingBookings] = await Promise.all([
      this.prisma.borrowRequest.count({ where: { userId, status: BorrowStatus.PENDING } }),
      this.prisma.borrowRequest.findMany({
        where: { userId, status: BorrowStatus.APPROVED },
        select: { dueDate: true },
      }),
      this.prisma.borrowRequest.aggregate({
        where: { userId, status: BorrowStatus.RETURNED },
        _sum: { fineAmount: true },
      }),
      this.prisma.booking.count({
        where: { userId, status: BookingStatus.CONFIRMED, date: { gte: today } },
      }),
    ]);

    let overdue = 0;
    let runningFines = 0;
    for (const loan of borrowed) {
      if (!loan.dueDate) continue;
      const fine = calculateFine(loan.dueDate, now, FINE_PER_DAY);
      if (fine > 0) {
        overdue += 1;
        runningFines += fine;
      }
    }

    const alreadyCharged = Number(charged._sum.fineAmount ?? 0);
    return {
      openRequests,
      borrowedNow: borrowed.length,
      overdue,
      totalFines: Math.round((alreadyCharged + runningFines) * 100) / 100,
      upcomingBookings,
    };
  }
}
