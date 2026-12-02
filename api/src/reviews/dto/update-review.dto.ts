import { IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

// Both fields are optional so a patron can change just the rating or just the comment.
export class UpdateReviewDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(5)
  rating?: number;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  comment?: string;
}
