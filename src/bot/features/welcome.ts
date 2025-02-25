import { Keypair } from '@solana/web3.js'
import { Composer, InputFile } from "grammy";
import type { Context } from "#root/bot/context.js";
import { logHandle } from "#root/bot/helpers/logging.js";
import { Wallet } from '@coral-xyz/anchor'
import {
  weclomeKeyboard,
  walletKeyboard,
  deleteConfirmKeyboard,
} from '#root/bot//keyboards/control.js'
import * as WalletCtrl from "#root/server/controllers/WalletCtrl.js"
import { config } from '#root/config.js'
import bs58 from 'bs58'
import fs from "fs";
import { getBalance } from "#root/Orca/index.js";


const composer = new Composer<Context>();

const feature = composer.chatType("private");

feature.command("start", logHandle("command-start"), async (ctx) => {
  await home(ctx)
});


// Withdraw token
feature.callbackQuery(
  'btn_create_wallet',
  async (ctx) => {
    await ctx.reply(ctx.t('text.create_wallet_amount'))
    await ctx.conversation.exit()
    await ctx.conversation.enter('inputCreatetWalletNum')
  }
)

for (let i = 0; i < config.walletNum; i++) {
  feature.callbackQuery(
    'btn_wallet_' + i,
    async (ctx) => {
      const telegramId = ctx.from?.id ? ctx.from?.id : 0;
      const wallets = await WalletCtrl.getWalletByUser(telegramId);
      if (typeof wallets[i] !== undefined) {
        ctx.session.walletAddress = wallets[i].address;
        const wallet = new Wallet(Keypair.fromSecretKey(Uint8Array.from(bs58.decode(wallets[i].privateKey))))
        let balance = await getBalance(wallet);

        return ctx.reply(
          ctx.t('text.wallet_detail', { address: wallets[i].address, balance: balance }),
          {
            reply_markup: await walletKeyboard(ctx),
          }
        )
      } else {
        return ctx.reply(
          ctx.t('text.wallet_no_exist')
        );
      }
    }
  )
}

// Export Private key
feature.callbackQuery(
  'btn_export_key',
  logHandle('click-export-key'),
  async (ctx) => {
    const wallet = await WalletCtrl.getWalletByAddress(ctx.session.walletAddress);
    if (wallet) {
      await ctx.reply(ctx.t('text.show_private_key', { privateKey: wallet?.privateKey as string }));

    }
  }
)

feature.callbackQuery(
  'btn_delete_wallet',
  logHandle('click-delete-wallet'),
  async (ctx) => {
    await ctx.conversation.exit()
    await ctx.reply(ctx.t('text.delete_wallet'), {
      reply_markup: await deleteConfirmKeyboard(ctx),
    })
  }
)

feature.callbackQuery(
  'btn_back',
  logHandle('click-back-button'),
  async (ctx) => {
    await ctx.deleteMessage()
  }
)

feature.callbackQuery(
  'btn_delete_confirm',
  logHandle('click-delete-confirm'),
  async (ctx) => {
    await WalletCtrl.deleteWalletByAddress(ctx.session.walletAddress);
    await home(ctx);
  }
)

feature.callbackQuery(
  'btn_buy_token',
  logHandle('click-sell-token'),
  async (ctx) => {
    await ctx.reply(ctx.t('text.input_token_address'))
    await ctx.conversation.exit()
    await ctx.conversation.enter('inputBuyTokenAddress')
  }
)

feature.callbackQuery(
  'btn_sell_token',
  logHandle('click-sell-token'),
  async (ctx) => {
    await ctx.reply(ctx.t('text.input_token_address'))
    await ctx.conversation.exit()
    await ctx.conversation.enter('inputSellTokenAddress')
  }
)

feature.callbackQuery(
  'btn_setting_raydium',
  async (ctx) => {
    const wallet = await WalletCtrl.getWalletByAddress(ctx.session.walletAddress);
    await WalletCtrl.updateWalletByAddress(ctx.session.walletAddress, { poolOption: 'raydium' });
    const walletFee = new Wallet(Keypair.fromSecretKey(Uint8Array.from(bs58.decode(wallet?.privateKey as string))))
    let balance = await getBalance(walletFee);
    if (typeof wallet !== undefined) {
      return ctx.editMessageText(
        ctx.t('text.wallet_detail', { address: wallet?.address as string, balance: balance }),
        {
          reply_markup: await walletKeyboard(ctx),
        }
      )
    } else {
      return ctx.reply(
        ctx.t('text.wallet_no_exist')
      );
    }
  }
)

feature.callbackQuery(
  'btn_setting_orca',
  async (ctx) => {
    const wallet = await WalletCtrl.getWalletByAddress(ctx.session.walletAddress);
    await WalletCtrl.updateWalletByAddress(ctx.session.walletAddress, { poolOption: 'orca' });
    const walletFee = new Wallet(Keypair.fromSecretKey(Uint8Array.from(bs58.decode(wallet?.privateKey as string))))
    let balance = await getBalance(walletFee);
    if (typeof wallet !== undefined) {
      return ctx.editMessageText(
        ctx.t('text.wallet_detail', { address: wallet?.address as string, balance: balance }),
        {
          reply_markup: await walletKeyboard(ctx),
        }
      )
    } else {
      return ctx.reply(
        ctx.t('text.wallet_no_exist')
      );
    }
  }
)

feature.callbackQuery(
  'btn_export_wallet',
  async (ctx) => {
    const telegramId = ctx.from?.id ? ctx.from?.id : 0;
    const wallets = await WalletCtrl.getWalletByUser(telegramId);
    let jsonData: any = [];
    wallets.forEach(wallet => {
      let newData = {
        publicKey: wallet.address,
        privateKey: wallet.privateKey,
      }
      jsonData.push(newData);

    });
    const content = JSON.stringify(jsonData);
    const filename = "src/server/data/" + (new Date().getTime()) + ".json";
    fs.appendFile(filename, content, function (err) {
      if (err) {
        console.log('there was an error: ', err);
        return;
      }
      console.log('data was appended to file');
    });

    await ctx.replyWithDocument(new InputFile(filename));

    fs.unlink(filename, (err) => {
      if (err) throw err;
      console.log('path was deleted');
    });
  }
)


export const home = async (ctx: Context) => {


  return ctx.reply(
    ctx.t('text.welcome'),
    {
      reply_markup: await weclomeKeyboard(ctx),
    }
  )
}

export { composer as welcomeFeature };
