import { Schema, model } from 'mongoose'

export interface IUser {
    telegramId: number,
    createdAt: Date
}

const userSchema = new Schema<IUser>({
    telegramId: {
        type: Number,
        required: true,
    },
    createdAt: {
        type: Date,
        default: Date.now,
    },
})

export const User = model<IUser>('users', userSchema)