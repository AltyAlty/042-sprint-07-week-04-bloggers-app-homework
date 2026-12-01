import { ApiProperty } from '@nestjs/swagger';
import { UserGameStatistics, UserGameStatisticsList } from '../../domain/user-game-statistics.entity';
import { PlayerOutputDTO } from './game.output-dto';

/*Output DTO для игровой статистики пользователя.*/
export class UserGameStatisticsOutputDTO {
  @ApiProperty({ example: 0, description: 'Total score' })
  public sumScore: number;

  @ApiProperty({ example: 0, description: 'Average score' })
  public avgScores: number;

  @ApiProperty({ example: 0, description: 'Game count' })
  public gamesCount: number;

  @ApiProperty({ example: 0, description: 'Win count' })
  public winsCount: number;

  @ApiProperty({ example: 0, description: 'Loss count' })
  public lossesCount: number;

  @ApiProperty({ example: 0, description: 'Draw count' })
  public drawsCount: number;

  /*Маппер для преобразования игровой статистики пользователя из БД в подготовленную для отправки клиенту игровую
  статистику пользователя.*/
  public static mapFromUserGameStatisticsToUserGameStatisticsOutputDTO(
    userGameStatistics: UserGameStatistics
  ): UserGameStatisticsOutputDTO {
    const dto: UserGameStatisticsOutputDTO = new UserGameStatisticsOutputDTO();
    dto.sumScore = userGameStatistics.sumScore;
    dto.avgScores = userGameStatistics.avgScores;
    dto.gamesCount = userGameStatistics.gamesCount;
    dto.winsCount = userGameStatistics.winsCount;
    dto.lossesCount = userGameStatistics.lossesCount;
    dto.drawsCount = userGameStatistics.drawsCount;
    return dto;
  }
}

/*Output DTO для игровой статистики пользователя в топе.*/
export class TopUserGameStatisticsOutputDTO extends UserGameStatisticsOutputDTO {
  @ApiProperty({ type: PlayerOutputDTO, description: 'Player data' })
  public player: PlayerOutputDTO;

  /*Маппер для преобразования игровой статистики пользователя из БД в подготовленную для отправки клиенту игровую
  статистику пользователя в топе.*/
  public static mapFromUserGameStatisticsToTopUserGameStatisticsOutputDTO(
    userGameStatistics: UserGameStatistics
  ): TopUserGameStatisticsOutputDTO {
    const dto: TopUserGameStatisticsOutputDTO = new TopUserGameStatisticsOutputDTO();
    dto.sumScore = userGameStatistics.sumScore;
    dto.avgScores = userGameStatistics.avgScores;
    dto.gamesCount = userGameStatistics.gamesCount;
    dto.winsCount = userGameStatistics.winsCount;
    dto.lossesCount = userGameStatistics.lossesCount;
    dto.drawsCount = userGameStatistics.drawsCount;
    dto.player = { id: userGameStatistics.user.id, login: userGameStatistics.user.login };
    return dto;
  }

  /*Маппер для преобразования игровых статистик пользователей из БД в подготовленный для отправки клиенту топ игровых
  статистик пользователей.*/
  public static mapFromUserGameStatisticsListToTopUserGameStatisticsListOutputDTO(
    userGameStatisticsList: UserGameStatisticsList
  ): TopUserGameStatisticsListOutputDTO {
    return userGameStatisticsList.map((userGameStatistics: UserGameStatistics): TopUserGameStatisticsOutputDTO =>
      TopUserGameStatisticsOutputDTO.mapFromUserGameStatisticsToTopUserGameStatisticsOutputDTO(userGameStatistics)
    );
  }
}

/*Output DTO для топа игровых статистик пользователей.*/
export type TopUserGameStatisticsListOutputDTO = TopUserGameStatisticsOutputDTO[];
