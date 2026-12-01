import { Query } from '@nestjs/cqrs';
import { GetTopUserGameStatisticsListQueryInputDTO } from '../../api/input-dto/query/get-top-user-game-statistics-list-query.input-dto';
import { PaginationMetaDataOutputDTO } from '../../../../core/pagination/output-dto/pagination-meta-data.output-dto';
import { TopUserGameStatisticsListOutputDTO } from '../../api/output-dto/user-game-statistics.output-dto';

/*Запрос для поиска топа игровых статистик пользователей.*/
export class GetTopUserGameStatisticsListQuery extends Query<
  PaginationMetaDataOutputDTO<TopUserGameStatisticsListOutputDTO>
> {
  public constructor(public readonly dto: GetTopUserGameStatisticsListQueryInputDTO) {
    super();
  }
}
