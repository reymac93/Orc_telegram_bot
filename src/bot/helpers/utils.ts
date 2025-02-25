
export const isNumeric = (val: string): boolean => {
    return !Number.isNaN(Number(val))
}