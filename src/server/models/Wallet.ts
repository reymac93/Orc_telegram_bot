import { Schema, model } from 'mongoose'

export interface IWallet {
    address: string,
    telegramId: number,
    privateKey: string,
    poolOption: string
}

const walletSchema = new Schema<IWallet>({
    address: {
        type: String,
        required: true,
    },
    telegramId: {
        type: Number,
        required: true,
    },
    privateKey: {
        type: String,
        required: true,
    },
    poolOption: {
        type: String,
        required: true,
        default: "raydium",
        enum: ["raydium", "orca"],
    },
})

export const Wallet = model<IWallet>('wallets', walletSchema)