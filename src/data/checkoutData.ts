import type { CartItem } from "../types/product";

export const money = (value: number) => value.toLocaleString("ko-KR") + "원";
export const subtotal = (items: CartItem[]) => items.reduce((sum, item) => sum + (item.price ?? 0) * item.count, 0);

export function getShippingAmounts(amount: number, waiveShipping: boolean) {
    const standard = amount >= 139900 ? 0 : 13200;
    const discount = waiveShipping ? standard : 0;
    return { standard, discount, charged: standard - discount };
}
