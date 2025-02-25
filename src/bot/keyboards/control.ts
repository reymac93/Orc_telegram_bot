import { InlineKeyboard } from "grammy";
import type { Context } from "#root/bot/context.js";
import * as WalletCtrl from "#root/server/controllers/WalletCtrl.js"


export const weclomeKeyboard = async (ctx: Context) => {
  const telegramId = ctx.from?.id ? ctx.from?.id : 0;
  const wallets = await WalletCtrl.getWalletByUser(telegramId);

  const keyboard =
    new InlineKeyboard()
      .text(ctx.t('label.create_wallet'), 'btn_create_wallet')
      .text(ctx.t('label.export_wallet'), 'btn_export_wallet')
      .row();
  wallets.map((wallet, index) => {
    keyboard
      .text(
        ctx.t('text.wallet_list', { index: index + 1, address: wallet.address }),
        `btn_wallet_${index}`
      )
      .row()
  })
  return keyboard;
}


export const walletKeyboard = async (ctx: Context) => {
  const wallet = await WalletCtrl.getWalletByAddress(ctx.session.walletAddress);
  return new InlineKeyboard()
    .text(ctx.t('label.buy'), 'btn_buy_token')
    .text(ctx.t('label.sell'), 'btn_sell_token')
    .row()
    .text(ctx.t('label.export_key'), 'btn_export_key')
    .text(ctx.t('label.delete_wallet'), 'btn_delete_wallet')
    .row()
    .text(
      (wallet?.poolOption == 'raydium' ? '🟢 ' : '🔴 ') +
      ctx.t('label.raydium'),
      'btn_setting_raydium'
    )
    .text(
      (wallet?.poolOption == 'orca' ? '🟢 ' : '🔴 ') +
      ctx.t('label.orca'),
      'btn_setting_orca'
    )
    .row()
    .text(ctx.t('label.back'), 'btn_back')
}

export const deleteConfirmKeyboard = async (ctx: Context) => {
  return new InlineKeyboard()
    .text(ctx.t('label.cancel'), 'btn_back')
    .text(ctx.t('label.confirm'), 'btn_delete_confirm')
}