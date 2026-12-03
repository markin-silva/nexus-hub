# Design System

Visual and interaction rules for everything in `frontend/`. Read this file before creating or editing any component or style. It follows [ADR-0007](adr/0007-privacy-first-minimalist-ux.md): minimalist, strictly functional, no decoration for its own sake.

## Principles

- **Mobile-first.** Write the base classes for a phone, then add `sm:` and up only where the layout needs it.
- **Flat.** No shadows (`shadow-none`), no gradients, no glow. Hierarchy comes from borders, spacing and weight.
- **Light and dark.** Both themes are first-class. Every color class has a `dark:` counterpart.
- **Portuguese.** All user-facing text is in `pt-BR`. Code, comments and identifiers stay in English.
- **Touch-friendly.** Every interactive element is at least 44px tall (`min-h-11`).

## Foundations

| Token      | Value                                                                       |
| ---------- | --------------------------------------------------------------------------- |
| Neutral    | Tailwind `slate`                                                            |
| Accent     | Tailwind `orange` (focus rings, primary action, selection)                  |
| Danger     | Tailwind `red`                                                              |
| Border     | `1px`, `border-slate-200` / `dark:border-slate-800`                         |
| Card       | `rounded-xl`                                                                |
| Input/Btn  | `rounded-lg`                                                                |
| Icons      | [`lucide-react`](https://lucide.dev), decorative icons get `aria-hidden`    |
| Font       | `font-sans` (system stack), `antialiased`                                   |

### Page base

Applied once on `body` in `index.css`:

```
bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-50 font-sans antialiased selection:bg-orange-500/20
```

### Surfaces

| Surface | Light                           | Dark                              |
| ------- | ------------------------------- | --------------------------------- |
| Page    | `bg-slate-50`                   | `dark:bg-slate-950`               |
| Card    | `bg-white border-slate-200`     | `dark:bg-slate-900 dark:border-slate-800` |
| Input   | `bg-slate-50 border-slate-200`  | `dark:bg-slate-950 dark:border-slate-800` |

### Text

| Role      | Light             | Dark                    |
| --------- | ----------------- | ----------------------- |
| Primary   | `text-slate-900`  | `dark:text-slate-50`    |
| Label     | `text-slate-700`  | `dark:text-slate-300`   |
| Secondary | `text-slate-600`  | `dark:text-slate-400`   |
| Link      | `text-orange-600 hover:underline` | `dark:text-orange-400` |

## Theme

- Dark mode uses the class strategy: `@custom-variant dark (&:where(.dark, .dark *));` in `index.css`.
- `ThemeProvider` (`src/theme/`) starts from `prefers-color-scheme`, persists an explicit choice in `localStorage` (key `theme`) and toggles the `dark` class on `document.documentElement`.
- Components read and change the theme only through `useTheme()`. The `ThemeToggle` component is the only UI that switches it.
- A tiny inline script in `index.html` sets the class before first paint to avoid a flash.

## Components

All shared components live in `src/components/ui/`. Prefer them over ad hoc markup.

| Component     | Purpose                                                        |
| ------------- | -------------------------------------------------------------- |
| `BrandLogo`   | Top-bar solid orange hexagon tile and product name (`Nexus Hub`) |
| `AuthLayout`  | Shared shell: fixed top bar, card centered in the remaining space (`flex-1`), footer |
| `ToastContainer` | Fixed notifications at the top of the screen (`useToast()`) |
| `FormField`   | Label, input and inline field errors                           |
| `Alert`       | Global error banner (`role="alert"`)                           |
| `Button`      | `primary` (orange) and `secondary` (bordered). `isLoading` disables it and shows a spinner |
| `ThemeToggle` | Light/dark switch                                              |

### Form field

- Label: `mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300`.
- Input: `min-h-11 w-full rounded-lg border px-3.5 text-base sm:text-sm` on `bg-slate-50 dark:bg-slate-950`, placeholder `slate-400` / `dark:slate-500`, focus `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500`. `text-base` on mobile prevents iOS zoom on focus.
- Border: `border-slate-200 dark:border-slate-800`, or `border-red-500` when the field has an error.
- Field error: `mt-1 text-xs text-red-600 dark:text-red-400`, linked with `aria-describedby`, input gets `aria-invalid`.

### Forms

- Every `<form>` has `noValidate`. Validation is done by Zod and shown inline, so the browser's native bubbles never compete with it.
- Schemas live next to their feature (`src/auth/schemas.ts`). Do not call the API when the input is invalid.
- Use the `useZodForm` hook (`src/forms/useZodForm.ts`) for every form. Do not wire validation by hand.
- Server field errors (RFC 9457 `errors`) are mapped to the same inline slot.
- Auth card title describes the screen (`Acesse sua conta`, `Crie sua conta`), with a subtitle below it. The submit button names the action (`Entrar`, `Criar conta`).
- Alternative action links (`Não tem uma conta? Cadastre-se`) are centered below the form.
- Card header: solid orange tile (`bg-orange-600`, `dark:bg-orange-500`) with a `Hexagon` icon (`strokeWidth={2.25}`), then the uppercase brand name `NEXUS HUB` (`text-xs font-bold tracking-widest uppercase text-orange-600`), then the `<h1>`.
- Password minimum is 8 characters on both client and server. Confirmation must match (`As senhas não coincidem`).
- Toasts (`ToastContainer`) are for feedback outside a form, such as "Conta criada com sucesso!". Errors stay inline or in `Alert`.

### Padrões de Componentes e Feedback

**Validação de formulários: validar ao sair do campo (`onBlur`) e revalidar em tempo real após tocado (`onChange`).**

- **Ao sair do campo (`onBlur`):** o campo fica "tocado" e mostra o erro dele, se houver. Assim o erro aparece quando o usuário termina de preencher, e não no meio da digitação.
- **Ao digitar (`onChange`):** depois que o campo está tocado (ou após a primeira tentativa de envio), o schema é revalidado a cada tecla. O erro some assim que o valor fica válido e volta se ele ficar inválido de novo (por exemplo, a confirmação de senha).
- **Ao enviar (`onSubmit`):** todos os campos ficam tocados e o schema completo é validado antes de chamar a API. Erros do servidor (RFC 9457 `errors`) são mostrados no campo correspondente e somem quando o usuário edita aquele campo.
- **Nunca** mostrar erro de um campo intocado enquanto o usuário ainda está preenchendo o formulário.
- Implementação: `useZodForm(schema, initialValues)` devolve `form.field(name)` (que espalha `value`, `onChange`, `onBlur` e `errors` no `FormField`) e `form.handleSubmit(onValid)`.

Para testar: `fireEvent.blur(input)` com valor inválido deve mostrar o erro; corrigir o valor deve removê-lo.

### Global error banner

Used for errors that are not tied to a field (invalid credentials, rate limit, network). Maps the RFC 9457 `detail`.

```
rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700
dark:border-red-900/50 dark:bg-red-950/50 dark:text-red-300
```

### Button

- Full width (`w-full`), `min-h-11`, `rounded-lg`, `text-sm font-medium`.
- Primary: `bg-orange-600 text-white hover:bg-orange-700`; dark: `bg-orange-500 text-slate-950 hover:bg-orange-400`.
- Secondary: `border border-slate-200 bg-transparent hover:bg-slate-100`; dark: `border-slate-800 hover:bg-slate-900`.
- `isLoading`: disabled, `aria-busy`, spinner `LoaderCircle` on the left, label unchanged.

## Error handling in UI

The API returns RFC 9457 problem details ([ADR-0015](adr/0015-api-error-contract.md)). Field errors (`errors`) render under their input; everything else renders in the global banner. Fallback message for unexpected failures: "Algo deu errado. Tente novamente."

## Do not

- Add `shadow-*` classes other than `shadow-none`.
- Use colors outside `slate`, `orange` and `red`.
- Use a size under `min-h-11` for anything clickable.
- Write user-facing text in English.
- Add custom fonts, images or any third-party asset.
