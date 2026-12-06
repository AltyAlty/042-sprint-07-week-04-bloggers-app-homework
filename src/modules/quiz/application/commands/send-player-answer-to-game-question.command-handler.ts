import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { SETTINGS } from '../../../../core/settings/settings';
import { GameQuestion } from '../../domain/game-question.entity';
import { Player, PlayerList } from '../../domain/player.entity';
import { PlayerAnswer, PlayerAnswerList } from '../../domain/player-answer.entity';
import { UserGameStatistics } from '../../domain/user-game-statistics.entity';
import { PlayerAnswerOutputDTO, PlayerAnswerStatusOutputDTO } from '../../api/output-dto/player-answer.output-dto';
import { PlayerAnswerStatusDomainDTO } from '../../domain/domain-dto/player-answer-status.domain-dto';
import { PlayerWinStatusDomainDTO } from '../../domain/domain-dto/player-win-status.domain-dto';
import { SendPlayerAnswerToGameQuestionCommand } from './send-player-answer-to-game-question.command';
import { QuizzesRepository } from '../../infrastructure/quizzes.repository';
import { DomainException, DomainExceptionCode } from '../../../../core/exceptions/domain/domain.exception';

/*Обработчик команды для отправки ответа игрока на вопрос в игре.*/
@CommandHandler(SendPlayerAnswerToGameQuestionCommand)
export class SendPlayerAnswerToGameQuestionCommandHandler implements ICommandHandler<SendPlayerAnswerToGameQuestionCommand> {
  public constructor(private readonly quizzesRepository: QuizzesRepository) {}

  public async execute({ dto }: SendPlayerAnswerToGameQuestionCommand): Promise<PlayerAnswerOutputDTO> {
    /*Просим репозиторий "QuizzesRepository" найти игрока с активной игрой по ID пользователя в БД.*/
    const player: Player | null = await this.quizzesRepository.findPlayerWithActiveGameByUserId(dto.userId);

    /*Если у пользователя нет активной игры, то выбрасываем исключение с информацией об этом.*/
    if (!player)
      throw new DomainException({
        code: DomainExceptionCode.CannotSendPlayerAnswerWithoutActiveGame,
        message: 'Cannot send an answer because the user has no active game',
      });

    /*Если у пользователя есть активная игра, то просим репозиторий "QuizzesRepository" посчитать количество ответов
    игрока по ID игрока в БД.*/
    const answeredCount: number = await this.quizzesRepository.countPlayerAnswersByPlayerId(player.id);

    /*Если игрок уже ответил на все вопросы, то выбрасываем исключение с информацией об этом.*/
    if (answeredCount >= SETTINGS.QUIZ_GAME_SETTINGS_QUESTIONS_PER_GAME)
      throw new DomainException({
        code: DomainExceptionCode.CannotSendPlayerAnswerWhenAllQuestionsAreAnswered,
        message: 'Cannot send an answer because the player has already answered all questions',
      });

    /*Если игрок еще не ответил на все вопросы, то просим репозиторий "QuizzesRepository" найти игроков в игре по ID
    игры в БД.*/
    let playerList: PlayerList = await this.quizzesRepository.findPlayerListByGameId(player.gameId);
    /*Получаем список оппонентов текущего игрока. В случае двух игроков в списке будет только один оппонент.*/
    const opponentList: PlayerList = playerList.filter((otherPlayer: Player): boolean => otherPlayer.id !== player.id);
    /*Создаем переменную, которая будет хранить оппонента, первым ответившего на все вопросы.*/
    let firstFinishedOpponent: Player | null = null;
    /*Создаем переменную, которая будет хранить время, когда оппонент, первый ответивший на все вопросы, ответил на
    последний вопрос.*/
    let firstFinishedOpponentAt: Date | null = null;
    /*Создаем переменную, которая будет хранить сколько оппонентов ответили на все вопросы.*/
    let finishedOpponentCount: number = 0;

    /*Перебираем оппонентов, чтобы попытаться выявить оппонента, первого ответившего на все вопросы.*/
    for (const opponent of opponentList) {
      /*Просим репозиторий "QuizzesRepository" найти ответы текущего оппонента по ID игрока в БД.*/
      const opponentAnswerList: PlayerAnswerList = await this.quizzesRepository.findPlayerAnswerListByPlayerId(
        opponent.id
      );

      /*Если текущий оппонент ответил не на все вопросы, то переходим к следующему оппоненту.*/
      if (opponentAnswerList.length < SETTINGS.QUIZ_GAME_SETTINGS_QUESTIONS_PER_GAME) continue;
      /*Если текущий оппонент ответил на все вопросы, то увеличиваем счетчик "finishedOpponentCount".*/
      finishedOpponentCount++;
      /*Получаем время ответа оппонента на последний вопрос.*/
      const finishedAt: Date = opponentAnswerList[SETTINGS.QUIZ_GAME_SETTINGS_QUESTIONS_PER_GAME - 1].createdAt;

      /*Если текущий оппонент первый ответил на все вопросы или ответил на все вопросы раньше предыдущего оппонента,
      также ответившего на все вопросы, то запоминаем текущего оппонента и время его ответа на последний вопрос.*/
      if (!firstFinishedOpponentAt || finishedAt.getTime() < firstFinishedOpponentAt.getTime()) {
        firstFinishedOpponent = opponent;
        firstFinishedOpponentAt = finishedAt;
      }
    }

    /*Если кто-то из оппонентов ответил на все вопросы и с момента его ответа на последний вопрос прошло больше времени,
    чем дается на ответ другим оппонентам в такой ситуации, то завершаем игру.*/
    if (
      firstFinishedOpponentAt &&
      Date.now() - firstFinishedOpponentAt.getTime() >
        SETTINGS.QUIZ_GAME_SETTINGS_TIME_TO_ANSWER_WHEN_OPPONENT_FINISHED_IN_MS
    ) {
      /*Бонусные очки даем, только если у игрока, первого ответившего на все вопросы, есть хотя бы один правильный
      ответ.*/
      if (firstFinishedOpponent!.score > 0) {
        /*Просим сущность "Player" добавить бонусные очки игроку, первому ответившему на все вопросы.*/
        firstFinishedOpponent!.addScore(SETTINGS.QUIZ_GAME_SETTINGS_BONUS_POINTS);
        /*Просим репозиторий "QuizzesRepository" сохранить игрока, получившего бонусные очки, в БД.*/
        await this.quizzesRepository.savePlayer(firstFinishedOpponent!);
      }

      /*Находим максимальный счет среди игроков.*/
      const maxScore: number = Math.max(...playerList.map((gamePlayer: Player): number => gamePlayer.score));

      /*Считаем сколько игроков набрали максимальный счет.*/
      const topPlayerCount: number = playerList.filter(
        (gamePlayer: Player): boolean => gamePlayer.score === maxScore
      ).length;

      /*Перебираем всех игроков, чтобы установить для них статус победы.*/
      for (const gamePlayer of playerList) {
        /*Если у игрока не максимальный счет, то он проигрывает, иначе если только у него максимальный счет, то он
        выигрывает, в остальных случаях - ничья.*/
        if (gamePlayer.score !== maxScore) {
          gamePlayer.setWinStatus(PlayerWinStatusDomainDTO.Lose);
        } else if (topPlayerCount === 1) {
          gamePlayer.setWinStatus(PlayerWinStatusDomainDTO.Win);
        } else {
          gamePlayer.setWinStatus(PlayerWinStatusDomainDTO.Draw);
        }

        /*Просим репозиторий "QuizzesRepository" сохранить измененного игрока в БД.*/
        await this.quizzesRepository.savePlayer(gamePlayer);

        /*Просим репозиторий "QuizzesRepository" найти игровую статистику пользователя по ID пользователя в БД.*/
        let userGameStatistics: UserGameStatistics | null = await this.quizzesRepository.findUserGameStatisticsByUserId(
          gamePlayer.userId
        );

        /*Если игровая статистика пользователя не была найдена, то просим сущность "UserGameStatistics" создать ее.*/
        if (!userGameStatistics) userGameStatistics = UserGameStatistics.create(gamePlayer.userId);
        /*Обновляем игровую статистику пользователя.*/
        userGameStatistics.update({ score: gamePlayer.score, winStatus: gamePlayer.winStatus! });
        /*Просим репозиторий "QuizzesRepository" сохранить игровую статистику пользователя в БД.*/
        await this.quizzesRepository.saveUserGameStatistics(userGameStatistics);
      }

      /*Завершаем игру.*/
      player.game.finish(
        new Date(
          firstFinishedOpponentAt.getTime() + SETTINGS.QUIZ_GAME_SETTINGS_TIME_TO_ANSWER_WHEN_OPPONENT_FINISHED_IN_MS
        )
      );

      /*Просим репозиторий "QuizzesRepository" сохранить завершенную игру в БД.*/
      await this.quizzesRepository.saveGame(player.game);

      /*Поскольку игра уже завершена, то выбрасываем исключение с информацией об этом.*/
      throw new DomainException({
        code: DomainExceptionCode.CannotSendPlayerAnswerWhenGameIsAlreadyFinished,
        message: 'Cannot send an answer because the game is already finished',
      });
    }

    /*Если никто из оппонентов не ответил на все вопросы или с момента ответа на последний вопрос одного из оппонентов
    не прошло больше времени, чем дается на ответ другим оппонентам в такой ситуации, то просим репозиторий
    "QuizzesRepository" найти следующий вопрос в игре вместе с вопросом по ID игры и позиции вопроса в игре в БД.*/
    const gameQuestion: GameQuestion | null =
      await this.quizzesRepository.findGameQuestionByGameIdAndGameQuestionPosition(player.gameId, answeredCount + 1);

    /*Просим сущность "Question" проверить ответ игрока.*/
    const playerAnswerStatus: PlayerAnswerStatusDomainDTO = gameQuestion!.question.checkAnswer(dto.answer);

    /*Просим сущность "PlayerAnswer" создать ответ игрока.*/
    const playerAnswer: PlayerAnswer = PlayerAnswer.create({
      playerId: player.id,
      gameQuestionId: gameQuestion!.id,
      body: dto.answer,
      status: playerAnswerStatus,
    });

    /*Просим репозиторий "QuizzesRepository" сохранить ответ игрока в БД.*/
    await this.quizzesRepository.savePlayerAnswer(playerAnswer);

    /*Если ответ правильный, то добавляем очки игроку.*/
    if (playerAnswerStatus === PlayerAnswerStatusDomainDTO.Correct) {
      /*Просим сущность "Player" добавить очки.*/
      player.addScore(SETTINGS.QUIZ_GAME_SETTINGS_POINTS_PER_CORRECT_ANSWER);
      /*Просим репозиторий "QuizzesRepository" сохранить измененного игрока в БД.*/
      await this.quizzesRepository.savePlayer(player);
    }

    /*Если игрок отвечал на последний вопрос, то проверяем, не пора ли завершать игру.*/
    if (answeredCount + 1 === SETTINGS.QUIZ_GAME_SETTINGS_QUESTIONS_PER_GAME) {
      /*Если все оппоненты ответили на все вопросы, то завершаем игру.*/
      if (finishedOpponentCount === opponentList.length) {
        /*Бонусные очки даем, только если у игрока, первого ответившего на все вопросы, есть хотя бы один правильный
        ответ.*/
        if (firstFinishedOpponent!.score > 0) {
          /*Просим сущность "Player" добавить бонусные очки игроку, первому ответившему на все вопросы.*/
          firstFinishedOpponent!.addScore(SETTINGS.QUIZ_GAME_SETTINGS_BONUS_POINTS);
          /*Просим репозиторий "QuizzesRepository" сохранить игрока, получившего бонусные очки, в БД.*/
          await this.quizzesRepository.savePlayer(firstFinishedOpponent!);
        }

        /*Поскольку количество очков игрока изменилось после первого получения игроков в игре, то просим репозиторий
        "QuizzesRepository" заново найти игроков в игре по ID игры в БД.*/
        playerList = await this.quizzesRepository.findPlayerListByGameId(player.gameId);
        /*Находим максимальный счет среди игроков.*/
        const maxScore: number = Math.max(...playerList.map((gamePlayer: Player): number => gamePlayer.score));

        /*Считаем сколько игроков набрали максимальный счет.*/
        const topPlayerCount: number = playerList.filter(
          (gamePlayer: Player): boolean => gamePlayer.score === maxScore
        ).length;

        /*Перебираем всех игроков.*/
        for (const gamePlayer of playerList) {
          /*Если у игрока не максимальный счет, то он проигрывает, иначе если только у него максимальный счет, то он
          выигрывает, в остальных случаях ничья.*/
          if (gamePlayer.score !== maxScore) {
            gamePlayer.setWinStatus(PlayerWinStatusDomainDTO.Lose);
          } else if (topPlayerCount === 1) {
            gamePlayer.setWinStatus(PlayerWinStatusDomainDTO.Win);
          } else {
            gamePlayer.setWinStatus(PlayerWinStatusDomainDTO.Draw);
          }

          /*Просим репозиторий "QuizzesRepository" сохранить измененного игрока в БД.*/
          await this.quizzesRepository.savePlayer(gamePlayer);

          /*Просим репозиторий "QuizzesRepository" найти игровую статистику пользователя по ID пользователя в БД.*/
          let userGameStatistics: UserGameStatistics | null =
            await this.quizzesRepository.findUserGameStatisticsByUserId(gamePlayer.userId);

          /*Если игровая статистика пользователя не была найдена, то просим сущность "UserGameStatistics" создать ее.*/
          if (!userGameStatistics) userGameStatistics = UserGameStatistics.create(gamePlayer.userId);
          /*Обновляем игровую статистику пользователя.*/
          userGameStatistics.update({ score: gamePlayer.score, winStatus: gamePlayer.winStatus! });
          /*Просим репозиторий "QuizzesRepository" сохранить игровую статистику пользователя в БД.*/
          await this.quizzesRepository.saveUserGameStatistics(userGameStatistics);
        }

        /*Завершаем игру.*/
        player.game.finish(new Date());
        /*Просим репозиторий "QuizzesRepository" сохранить завершенную игру в БД.*/
        await this.quizzesRepository.saveGame(player.game);
      }
    }

    /*Возвращаем данные об ответе игрока.*/
    return {
      questionId: gameQuestion!.questionId,
      answerStatus:
        playerAnswerStatus === PlayerAnswerStatusDomainDTO.Correct
          ? PlayerAnswerStatusOutputDTO.Correct
          : PlayerAnswerStatusOutputDTO.Incorrect,
      addedAt: playerAnswer.createdAt,
    };
  }
}
