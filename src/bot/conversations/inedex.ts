import { type Conversation } from '@grammyjs/conversations'
import { PublicKey } from '@solana/web3.js'
import { InlineKeyboard } from "grammy";
import { Context } from '#root/bot/context.js'

import { isNumeric } from '#root/bot//helpers/utils.js'
import * as WalletCtrl from "#root/server/controllers/WalletCtrl.js"
import { config } from '#root/config.js'
import { home } from '#root/bot/features/welcome.js'
import * as Raydium from "#root/Raydium/index.js"
import * as Orca from "#root/Orca/index.js"

type MyConversation = Conversation<Context>


export async function inputCreatetWalletNum(
    conversation: MyConversation,
    ctx: Context
) {
    const response = await conversation.waitForCallbackQuery([], {
        otherwise: async (newCtx) => {

            if (
                newCtx.message?.text !== undefined &&
                !newCtx.message?.text.startsWith('/')
            ) {
                if (isNumeric(newCtx.message?.text)) {
                    const amount = parseInt(newCtx.message?.text);
                    const telegramId = newCtx.from?.id ? newCtx.from?.id : 0;
                    const wallets = await WalletCtrl.getWalletByUser(telegramId);
                    if (amount == 0) {
                        await newCtx.reply(newCtx.t('text.invaild_wallet_amount'))
                        return;
                    }
                    if (amount + wallets.length > config.walletNum) {
                        await newCtx.reply(newCtx.t('text.over_wallet_amount', { amount: config.walletNum }))
                        return;
                    }
                    for (let i = 0; i < amount; i++) {
                        await WalletCtrl.createkWallet(telegramId);
                    }
                    await home(newCtx);

                } else {
                    await newCtx.reply(newCtx.t('text.invaild_wallet_amount'))
                }
            }
        },
    })
}


export async function inputBuyTokenAddress(
    conversation: MyConversation,
    ctx: Context
) {
    const response = await conversation.waitForCallbackQuery([], {
        otherwise: async (newCtx) => {

            if (
                newCtx.message?.text !== undefined &&
                !newCtx.message?.text.startsWith('/')
            ) {
                const tokenAddress = newCtx.message?.text;
                let token: PublicKey;
                try {
                    token = new PublicKey(tokenAddress)
                } catch (err) {
                    await newCtx.reply(newCtx.t('text.invaild_token_address'))
                    return;
                }
                const wallet = await WalletCtrl.getWalletByAddress(ctx.session.walletAddress);
                let res;
                await ctx.reply(newCtx.t('text.buy_text'));
                if (wallet?.poolOption == 'raydium') {
                    res = await Raydium.swap(wallet?.privateKey as string, tokenAddress, 'in');
                } else {
                    res = await Orca.swap(wallet?.privateKey as string, tokenAddress, 'in');
                }
                if (!res.status) {
                    await newCtx.reply(newCtx.t('text.swap_notify', { message: res.message }));
                } else {
                    await ctx.reply(ctx.t('label.success'), {
                        reply_markup: await new InlineKeyboard()
                            .url(
                                newCtx.t('label.solscan'),
                                `https://solscan.io/tx/${res.message as string}`
                            )
                    })
                }
            }
        },
    })
}

export async function inputSellTokenAddress(
    conversation: MyConversation,
    ctx: Context
) {
    const response = await conversation.waitForCallbackQuery([], {
        otherwise: async (newCtx) => {

            if (
                newCtx.message?.text !== undefined &&
                !newCtx.message?.text.startsWith('/')
            ) {
                const tokenAddress = newCtx.message?.text;
                let token: PublicKey;
                try {
                    token = new PublicKey(tokenAddress)
                } catch (err) {
                    await newCtx.reply(newCtx.t('text.invaild_token_address'))
                    return;
                }
                const wallet = await WalletCtrl.getWalletByAddress(newCtx.session.walletAddress);
                let res;
                await newCtx.reply(newCtx.t('text.sell_text'));
                if (wallet?.poolOption == 'raydium') {
                    res = await Raydium.swap(wallet?.privateKey as string, tokenAddress, 'out');

                } else {
                    res = await Orca.swap(wallet?.privateKey as string, tokenAddress, 'out');
                }
                if (!res.status) {
                    await newCtx.reply(newCtx.t('text.swap_notify', { message: res.message }));
                } else {
                    await ctx.reply(ctx.t('label.success'), {
                        reply_markup: await new InlineKeyboard()
                            .url(
                                newCtx.t('label.solscan'),
                                `https://solscan.io/tx/${res.message as string}`
                            )
                    })
                }
            }
        },
    })
}