import { Middleware } from 'grammy'
import { Context } from '#root/bot/context.js'
import { config } from '#root/config.js'
import * as userCtrl from '#root/server/controllers/UserCtrl.js'


export const middleware = (): Middleware<Context> => async (ctx, next) => {
  if (ctx.from?.is_bot === false) {
    const { id: userId, language_code: languageCode } = ctx.from

    const user = await userCtrl.checkUser(userId);
  }

  return next()
}
