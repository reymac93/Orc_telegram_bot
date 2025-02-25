import { Wallet } from '#root/server/models/Wallet.js'
import { Keypair } from "@solana/web3.js";
import bs58 from 'bs58'

export const createkWallet = async function (telegramId: number) {
    const keyPair = Keypair.generate();
    const secretKey = keyPair.secretKey;
    const privateKey = bs58.encode(secretKey);
    const feePayer = Keypair.fromSecretKey(bs58.decode(privateKey));

    const newWallet = new Wallet({
        address: feePayer.publicKey,
        telegramId,
        privateKey
    })

    return await newWallet.save();
}

export const getWalletByUser = async function (telegramId: number) {
    const wallets = await Wallet.find({ telegramId }).sort('address');
    return wallets;
}

export const getWalletByAddress = async function (address: string) {
    const wallet = await Wallet.findOne({ address });
    return wallet;
}

export const deleteWalletByAddress = async function (address: string) {
    await Wallet.deleteOne({ address });
}

export const updateWalletByAddress = async function (address: string, data: any) {
    const wallet = await Wallet.updateOne({ address }, data);
    return wallet;
}