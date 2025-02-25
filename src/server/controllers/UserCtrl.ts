import { User } from '#root/server/models/User.js'

export const checkUser = async function (telegramId: number) {
    const user = await User.findOne({ telegramId });
    if (!user) {
        const newUser = new User({
            telegramId
        })
        return await newUser.save();
    } else {
        return user;
    }
}