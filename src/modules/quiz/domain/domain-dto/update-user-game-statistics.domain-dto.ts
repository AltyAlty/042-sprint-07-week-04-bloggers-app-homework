import { PlayerWinStatusDomainDTO } from './player-win-status.domain-dto';

/*Domain DTO для изменения игровой статистики пользователя.*/
export class UpdateUserGameStatisticsDomainDTO {
  public score: number;
  public winStatus: PlayerWinStatusDomainDTO;
}
