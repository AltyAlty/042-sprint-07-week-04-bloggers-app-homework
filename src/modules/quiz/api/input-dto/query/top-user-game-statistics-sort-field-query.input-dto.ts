/*Input DTO для разрешенных значений query-параметра "sort", используемого при сортировке топа игровых статистик
пользователей с пагинацией.*/
export enum TopUserGameStatisticsSortFieldQueryInputDTO {
  SumScoreAsc = 'sumScore asc',
  SumScoreDesc = 'sumScore desc',
  AvgScoresAsc = 'avgScores asc',
  AvgScoresDesc = 'avgScores desc',
  GamesCountAsc = 'gamesCount asc',
  GamesCountDesc = 'gamesCount desc',
  WinsCountAsc = 'winsCount asc',
  WinsCountDesc = 'winsCount desc',
  LossesCountAsc = 'lossesCount asc',
  LossesCountDesc = 'lossesCount desc',
  DrawsCountAsc = 'drawsCount asc',
  DrawsCountDesc = 'drawsCount desc',
}
