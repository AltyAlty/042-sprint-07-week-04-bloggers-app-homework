import { Check, Column, Entity, JoinColumn, OneToOne, PrimaryColumn } from 'typeorm';
import { v7 } from 'uuid';
import { User } from '../../user/domain/users/users.entity';
import { PlayerWinStatusDomainDTO } from './domain-dto/player-win-status.domain-dto';
import { UpdateUserGameStatisticsDomainDTO } from './domain-dto/update-user-game-statistics.domain-dto';

/*Класс для сущности игровой статистики пользователя.*/
@Entity({ name: 'user_game_statistics', schema: 'public' })
@Check(
  'CHK_user_game_statistics_values_non_negative',
  '"sum_score" >= 0 AND "games_count" >= 0 AND "wins_count" >= 0 AND "losses_count" >= 0 AND "draws_count" >= 0'
)
@Check(
  'CHK_user_game_statistics_games_count_equals_results_sum',
  '"games_count" = "wins_count" + "losses_count" + "draws_count"'
)
@Check(
  'CHK_user_game_statistics_avg_scores_matches_sum_score',
  '"avg_scores" = COALESCE(ROUND("sum_score"::numeric / NULLIF("games_count", 0), 2), 0)'
)
export class UserGameStatistics {
  @PrimaryColumn('uuid', { name: 'id' })
  public id: string;

  @Column({ name: 'user_id', type: 'uuid', nullable: false })
  public userId: string;

  @Column({ name: 'sum_score', type: 'integer', nullable: false, default: 0 })
  public sumScore: number;

  @Column({
    name: 'avg_scores',
    type: 'numeric',
    precision: 4,
    scale: 2,
    nullable: false,
    default: 0,
    transformer: { to: (value: number): number => value, from: (value: string): number => Number(value) },
  })
  public avgScores: number;

  @Column({ name: 'games_count', type: 'integer', nullable: false, default: 0 })
  public gamesCount: number;

  @Column({ name: 'wins_count', type: 'integer', nullable: false, default: 0 })
  public winsCount: number;

  @Column({ name: 'losses_count', type: 'integer', nullable: false, default: 0 })
  public lossesCount: number;

  @Column({ name: 'draws_count', type: 'integer', nullable: false, default: 0 })
  public drawsCount: number;

  @OneToOne((): typeof User => User)
  @JoinColumn({ name: 'user_id' })
  public user: User;

  public static create(userId: string): UserGameStatistics {
    const userGameStatistics: UserGameStatistics = new UserGameStatistics();
    userGameStatistics.id = v7();
    userGameStatistics.userId = userId;
    userGameStatistics.sumScore = 0;
    userGameStatistics.avgScores = 0;
    userGameStatistics.gamesCount = 0;
    userGameStatistics.winsCount = 0;
    userGameStatistics.lossesCount = 0;
    userGameStatistics.drawsCount = 0;
    return userGameStatistics;
  }

  public update(dto: UpdateUserGameStatisticsDomainDTO): void {
    this.sumScore += dto.score;
    this.gamesCount += 1;
    if (dto.winStatus === PlayerWinStatusDomainDTO.Win) this.winsCount += 1;
    if (dto.winStatus === PlayerWinStatusDomainDTO.Lose) this.lossesCount += 1;
    if (dto.winStatus === PlayerWinStatusDomainDTO.Draw) this.drawsCount += 1;
    /*Умножаем на 100, чтобы не потерять дробную часть при округлении.*/
    this.avgScores = Math.round((this.sumScore * 100) / this.gamesCount) / 100;
  }
}

/*Тип для списка сущностей игровых статистик пользователей.*/
export type UserGameStatisticsList = UserGameStatistics[];
