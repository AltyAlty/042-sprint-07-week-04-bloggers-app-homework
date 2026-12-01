import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { UserGameStatisticsList } from '../../domain/user-game-statistics.entity';
import { PaginationMetaDataOutputDTO } from '../../../../core/pagination/output-dto/pagination-meta-data.output-dto';
import {
  TopUserGameStatisticsListOutputDTO,
  TopUserGameStatisticsOutputDTO,
} from '../../api/output-dto/user-game-statistics.output-dto';
import { GetTopUserGameStatisticsListQuery } from './get-top-user-game-statistics-list.query';
import { QuizzesQueryRepository } from '../../infrastructure/quizzes.query-repository';

/*Обработчик запроса для поиска топа игровых статистик пользователей.*/
@QueryHandler(GetTopUserGameStatisticsListQuery)
export class GetTopUserGameStatisticsListQueryHandler implements IQueryHandler<GetTopUserGameStatisticsListQuery> {
  public constructor(private readonly quizzesQueryRepository: QuizzesQueryRepository) {}

  public async execute({
    dto,
  }: GetTopUserGameStatisticsListQuery): Promise<PaginationMetaDataOutputDTO<TopUserGameStatisticsListOutputDTO>> {
    /*Просим query-репозиторий "QuizzesQueryRepository" найти топ игровых статистик пользователей в БД.*/
    const { items, totalCount }: { items: UserGameStatisticsList; totalCount: number } =
      await this.quizzesQueryRepository.findTopUserGameStatisticsList(dto);

    /*Преобразовываем игровые статистики пользователей из БД в подготовленный для отправки клиенту топ игровых статистик
    пользователей.*/
    const topListOutput: TopUserGameStatisticsListOutputDTO =
      TopUserGameStatisticsOutputDTO.mapFromUserGameStatisticsListToTopUserGameStatisticsListOutputDTO(items);

    /*Преобразовываем подготовленный для отправки клиенту топ игровых статистик пользователей в подготовленный для
    отправки клиенту с пагинацией топ игровых статистик пользователей и возвращаем его.*/
    return PaginationMetaDataOutputDTO.mapToOutputDTO({
      page: dto.pageNumber,
      pageSize: dto.pageSize,
      totalCount,
      items: topListOutput,
    });
  }
}
