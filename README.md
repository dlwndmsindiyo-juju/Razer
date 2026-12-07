# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is enabled on this template. See [this documentation](https://react.dev/learn/react-compiler) for more information.

Note: This will impact Vite dev & build performances.
You can also try [the experimental native React Compiler support in plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react/README.md#rust-react-compiler) by using `compiler: true` in the plugin options instead of using the Babel plugin.

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])

```

You can also install [eslint-plugin-react-x](https://npmx.dev/package/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://npmx.dev/package/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])

```
"# Razer" 

## 쇼핑몰 운영 기능

- 운영 API는 `/api/commerce`에서 Firebase ID 토큰을 확인합니다. Vercel 서버와 로컬 API에 같은 프로젝트의 `FIREBASE_SERVICE_ACCOUNT_JSON`을 서버 환경 변수로 설정합니다. 로컬 `npm run dev`는 이 API를 직접 제공합니다.
- Firebase Admin에서 담당 계정에 기존 커스텀 클레임을 보존한 채 `commerceOperator: true`를 설정합니다. 다시 로그인한 뒤 마이페이지의 계정 관리에서 쇼핑몰 운영 화면으로 이동합니다.
- 운영 Firestore 규칙에서 `users/{uid}` 문서의 소유자만 자기 장바구니를 읽고 쓸 수 있게 확인합니다. `commerceAccounts`와 그 주문 하위 컬렉션, `commerceInventory`, `commerceRequests`는 브라우저 직접 읽기·쓰기를 허용하지 않습니다. 기존 규칙의 광범위한 허용 조건도 이 컬렉션에 적용되지 않아야 합니다. 이 저장소는 운영 Firestore 규칙을 배포하지 않습니다.
- 이전 주문 기록인 `users/{uid}.orderList` 및 `OrderList`는 호환용으로 읽습니다. 신규 주문은 서버 전용 컬렉션에서 처리하므로 브라우저가 이전 주문 필드를 수정하지 못하도록 운영 규칙에서 제한합니다.
- 운영 화면에서 판매할 SKU별 수량을 등록합니다. 선택 가능한 상품과 커스텀 탑 쉘 SKU가 목록에 나옵니다. 재고가 미등록이거나 부족하면 주문 저장을 막습니다. 재고 차감, 주문 저장, 사용 쿠폰, 구매 실적 및 적립금 갱신을 같은 트랜잭션으로 처리합니다.
- 현재 주문 흐름은 테스트 주문입니다. 회원 실적은 배송비를 뺀 쿠폰 적용 후 상품 금액을 누적하고, 1%를 원 단위 내림으로 적립합니다. SILVER는 첫 주문, GOLD는 20만원 이상, VIP는 60만원 이상이며 각 등급 최초 도달 시 할인쿠폰 2장을 발급합니다. 반품 완료 시 신규 주문의 실적과 적립금을 차감합니다. 회수 상품 재판매 가능 여부는 운영자가 확인한 뒤 재고를 수정합니다.
- 반품·교환 및 제품 지원의 신규 요청은 운영 화면에서 처리합니다. 운영 화면의 기존 요청 가져오기로 프로필에 저장된 요청도 중복 없이 이관할 수 있습니다. 회수 단계는 처리 상태를 기록합니다. 택배사에 자동으로 회수를 접수하지 않습니다.
