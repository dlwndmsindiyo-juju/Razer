import type { ReactNode } from "react";
import { Link } from "react-router-dom";

// 안내 문구 속 링크는 모두 사이트 안 페이지로
export const Go = ({ to, children }: { to: string; children: ReactNode }) => <Link to={to}>{children}</Link>;
export const Mark = ({ children }: { children: ReactNode }) => <em className="warranty-answer__mark">{children}</em>;

// 보증 기간 표 · ^ 표시는 아래 각주 번호
type PeriodRow = { product: string; period: string; marks?: string[]; extra?: { text: string; marks: string[] } };
const periodRows: PeriodRow[] = [
    { product: "Razer 노트북", period: "-" },
    { product: "2021년 및 그 이전 모델", period: "1년", marks: ["^"] },
    { product: "2022년 및 그 이후 모델", period: "1년", marks: ["^"], extra: { text: "배터리 2년 제한 보증", marks: ["^"] } },
    { product: "Razer Phone 및 전화 액세사리", period: "1년" },
    { product: "Razer 마우스", period: "2년" },
    { product: "Razer Viper Mini Signature Edition", period: "3년" },
    { product: "Razer 키보드 및 키패드", period: "2년", marks: ["^", "^^"] },
    { product: "Razer Huntsman Signature Edition", period: "5년" },
    { product: "Razer 헤드셋, 이어폰 및 이어버드", period: "2년", marks: ["^", "^^"] },
    { product: "Razer 무선 마우스 및 마우스 패드 번들", period: "2년", marks: ["^", "^^"] },
    { product: "Razer 마우스 패드", period: "1년", marks: ["^", "^^^"] },
    { product: "Razer 스피커 시스템 및 방송 장비", period: "1년" },
    { product: "Razer 컨트롤러 및 충전기", period: "1년" },
    { product: "Razer 라우터 (싱텔 제외)", period: "1년" },
    { product: "Razer 라우터 (싱텔)", period: "2년" },
    { product: "Razer Monitors", period: "1년" },
    { product: "웨어러블 (스마트워치 & 아이웨어)", period: "2년" },
    { product: "Razer 케이스 팬", period: "2년" },
    { product: "Razer 수냉 쿨링", period: "2년" },
    { product: "Razer Katana 전원 공급 장치", period: "5년" },
    { product: "Razer Fan and RGB Controllers", period: "2년" },
    { product: "Razer 케이스", period: "1년" },
    { product: "Razer 시스템 액세사리", period: "1년" },
    { product: "Razer Laptop Cooling Pad", period: "2년" },
    { product: "Razer 도크", period: "1년" },
    { product: "Razer USB C Dock", period: "2년" },
    { product: "Wearable Air Purifiers", period: "1년" },
    { product: "Razer 게이밍 액세사리", period: "1년", marks: ["^", "^^"] },
    { product: "Razer 무선 장치용 충전식 배터리", period: "1년", marks: ["^", "^^", "^^^^"] },
    { product: "Razer Iskur", period: "3년" },
    { product: "Razer Iskur V2", period: "3년" },
    { product: "Razer Enki 제품군", period: "3년" },
];
const periodGroups = [
    { name: "Razer Fujin 제품군", rows: [["메시 등받이 및 시트 팬", "1년"], ["의자 프레임, 구조 및 암레스트", "5년"], ["Razer Fujin Pro Headforest", "5년"], ["Razer Fujin Headforest", "프레임 3년 / 망사 1년"]] },
    { name: "Razer Soma 제품군", rows: [["기계 부품과 동작부", "3년"], ["전자 부품", "2년"]] },
];

const Marks = ({ marks }: { marks?: readonly string[] }) =>
    <>{marks?.map((mark, index) => <sup key={index} className="warranty-table__mark">{mark}</sup>)}</>;

export const PeriodTable = () => (
    <table className="warranty-table">
        <thead><tr><th colSpan={2}>제품</th><th>보증 기간</th></tr></thead>
        <tbody>
            {periodRows.map(({ product, period, marks, extra }) => <tr key={product}>
                <td colSpan={2}>{product}</td>
                <td>{period}<Marks marks={marks} />{extra && <> {extra.text}<Marks marks={extra.marks} /></>}</td>
            </tr>)}
            {periodGroups.map(({ name, rows }) => rows.map(([product, period], index) => <tr key={name + product}>
                {index === 0 && <td rowSpan={rows.length}>{name}</td>}
                <td>{product}</td>
                <td>{period}</td>
            </tr>))}
            <tr><td colSpan={2}>Razer 의자 액세사리</td><td>1년</td></tr>
        </tbody>
    </table>
);
