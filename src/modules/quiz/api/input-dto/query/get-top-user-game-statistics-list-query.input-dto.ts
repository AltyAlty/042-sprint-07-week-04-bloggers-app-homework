import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsArray, IsEnum, IsOptional } from 'class-validator';
import { DefaultPaginationSettingsInputDTO } from '../../../../../core/pagination/input-dto/default-pagination-settings.input-dto';
import { TopUserGameStatisticsSortFieldQueryInputDTO } from './top-user-game-statistics-sort-field-query.input-dto';

/*Input DTO для query-параметров при поиске топа игровых статистик пользователей. Наследуется от класса
"DefaultPaginationSettingsInputDTO", где уже есть поля пагинации по умолчанию.*/
export class GetTopUserGameStatisticsListQueryInputDTO extends DefaultPaginationSettingsInputDTO {
  @ApiPropertyOptional({
    enum: TopUserGameStatisticsSortFieldQueryInputDTO,
    isArray: true,
    default: [
      TopUserGameStatisticsSortFieldQueryInputDTO.AvgScoresDesc,
      TopUserGameStatisticsSortFieldQueryInputDTO.SumScoreDesc,
    ],
    description: 'Term to sort by',
  })
  @IsEnum(TopUserGameStatisticsSortFieldQueryInputDTO, {
    each: true,
    message: 'Field "$property" must contain only allowed values',
  })
  @IsArray()
  @Transform(({ value }: { value: unknown }): unknown => (Array.isArray(value) ? value : [value]))
  @IsOptional()
  public sort: TopUserGameStatisticsSortFieldQueryInputDTO[] = [
    TopUserGameStatisticsSortFieldQueryInputDTO.AvgScoresDesc,
    TopUserGameStatisticsSortFieldQueryInputDTO.SumScoreDesc,
  ];
}
