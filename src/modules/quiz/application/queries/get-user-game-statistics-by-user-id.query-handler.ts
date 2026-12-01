import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { UserGameStatistics } from '../../domain/user-game-statistics.entity';
import { UserGameStatisticsOutputDTO } from '../../api/output-dto/user-game-statistics.output-dto';
import { GetUserGameStatisticsByUserIdQuery } from './get-user-game-statistics-by-user-id.query';
import { QuizzesQueryRepository } from '../../infrastructure/quizzes.query-repository';

/*Обработчик запроса для поиска игровой статистики пользователя по ID пользователя.*/
@QueryHandler(GetUserGameStatisticsByUserIdQuery)
export class GetUserGameStatisticsByUserIdQueryHandler implements IQueryHandler<GetUserGameStatisticsByUserIdQuery> {
  public constructor(private readonly quizzesQueryRepository: QuizzesQueryRepository) {}

  public async execute({ userId }: GetUserGameStatisticsByUserIdQuery): Promise<UserGameStatisticsOutputDTO> {
    /*Просим query-репозиторий "QuizzesQueryRepository" найти игровую статистику пользователя по ID пользователя в БД.*/
    let userGameStatistics: UserGameStatistics | null =
      await this.quizzesQueryRepository.findUserGameStatisticsByUserId(userId);

    /*Если игровая статистика пользователя не была найдена, то просим сущность "UserGameStatistics" создать ее.*/
    if (!userGameStatistics) userGameStatistics = UserGameStatistics.create(userId);
    /*Преобразовываем игровую статистику пользователя из БД в подготовленную для отправки клиенту игровую статистику
    пользователя и возвращаем ее.*/
    return UserGameStatisticsOutputDTO.mapFromUserGameStatisticsToUserGameStatisticsOutputDTO(userGameStatistics);
  }
}
