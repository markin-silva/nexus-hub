# Design System

Visual and interaction rules for everything in `frontend/`. Read this file before creating or editing any component or style. It follows [ADR-0007](adr/0007-privacy-first-minimalist-ux.md): minimalist, strictly functional, no decoration for its own sake.

## Principles

- **Mobile-first.** Write the base classes for a phone, then add `sm:` and up only where the layout needs it.
- **Flat.** No shadows (`shadow-none`), no gradients, no glow. Hierarchy comes from borders, spacing and weight.
- **Light and dark.** Both themes are first-class. Every color class has a `dark:` counterpart.
- **Portuguese.** All user-facing text is in `pt-BR`. Code, comments and identifiers stay in English.
- **Touch-friendly.** Every interactive element is at least 44px tall (`min-h-11`). Compact actions (card buttons, `IconButton`) may shrink to 36px from `sm:` up, where the pointer is a mouse.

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
| `Button`      | `primary` (orange) and `secondary` (bordered). `soft` is a light orange tint for a call to action that sits beside a solid one (a screen's only primary action stays `primary`). `isLoading` disables it and shows a spinner. Full width by default; `fullWidth={false}` for inline actions |
| `IconButton`  | Square icon-only action (`size-11`, `sm:size-9`), `aria-label` and `title` required. Semantic variants, one per meaning: `adjust` (orange, `SlidersHorizontal`, adjust a pocket value), `edit` (sky, `Pencil`), `archive` (amber, `Archive`), `restore` (emerald, `ArchiveRestore`), `danger` (red, `Trash2`, delete). Reuse them on every list row (transactions, cards, recurrences, budgets, goals) |
| `SelectField` | Label, styled dropdown (combobox button and listbox, keyboard and screen-reader friendly) and inline field errors, same look as `FormField`. Takes `<option>` children like a native select. Never use a native `<select>` in a dialog or form: its popup cannot follow the theme |
| `AppLayout`   | Shell of logged-in screens: sticky top bar (brand, module navigation, e-mail, theme, logout), content up to `max-w-6xl`, and a bottom tab bar on phones |
| `Modal`       | Dialog over a dimmed backdrop: bottom sheet on phones, centered card from `sm`. Closes with Escape, outside click or the close button. Mount it conditionally so its form starts fresh |
| `SegmentedControl` | Short list of exclusive choices side by side (`Despesa` / `Receita`). Not a native input, so it uses `useZodForm`'s `setValue` |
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
- **The submit button is disabled until every required field is filled** (not necessarily valid: format errors still appear inline, per the validation rule below). While the request is running it also shows `isLoading`. Forms written before this rule (auth, finance prototype) are updated as they are touched.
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

## Finance screens

Conventions introduced by the Finance module ([finance-spec](finance-spec.md), [ADR-0016](adr/0016-finance-data-model-conventions.md)). The reference mockup is `docs/prototypes/nexus_hub_prot_tipo_m_dulo_de_finan_as_v1.html`.

- **Structure:** module header (title, time zone chip, currency switch, competence stepper), then tabs (`Visão Geral`, `Lançamentos`), then the tab content. The period and currency live in the URL (`?from=2026-12&to=2026-12&currency=BRL`) and follow the user across tabs.
- **One currency at a time.** Every figure on a screen is in the selected currency. Currencies are never added together (ADR-0016).
- **Forms are modals** (`Modal`), opened from buttons in the tabs, not separate pages.
- **Money** is formatted only through `formatMoney(minor, currency)` (`src/finance/money.ts`) and every amount carries `tabular-nums`. Text typed by the user goes through `parseAmount`.
- **Dates** are shown as `dd/mm/yyyy` through `formatDate`, never through `Date` and a time zone. Month inputs use `type="month"`, which Firefox on desktop shows as a plain `YYYY-MM` text field.
- **Period:** the stepper in the header moves one month (or the length of the range). `Lançamentos` also offers shortcuts (Este mês, Mês passado, Próximo mês, Este ano) and an open "De" / "Até" range.
- **Real vs. beta:** `/finance` shows what already runs on the API (today, the accounts card). `/finance/beta` is the full prototype on in-memory data, marked with an amber banner, and goes away when the real screens cover it.
- **Accounts:** each row has icon buttons to edit and archive. Editing changes only the name and the kind (the currency and the opening balance are fixed at creation and shown as text). Archiving asks for confirmation; an archived account, its transactions and its balance disappear from every screen and total.
- **Dashboard blocks** (`Visão Geral`): status pills, five KPI cards (Saldo Atual, Saldo Projetado, Receitas, Despesas, Resultado), accounts and pockets, expenses by category (orange bars) and the last three months (paired green and red bars).
- **Transaction rows:** icon tile, description, `category • account • date`, signed amount, and a status badge that is also the pay/unpay button. Tapping the left side opens the edit dialog, where deletion is confirmed in two steps. Canceled rows are dimmed and struck through.

### Semantic colors

Besides `slate`, `orange` and `red`, finance data uses two more roles. Use them only for these meanings, never for decoration:

| Role | Color | Used for |
| --- | --- | --- |
| Positive | `emerald` | Income amounts, paid status, result above zero, bars of income |
| Warning | `amber` | Pending status and the pending counter |
| Danger | `red` | Overdue status, expenses in totals, negative result, bars of expense |
| Accent | `orange` | Actions, active tab, pockets, progress bars |

## Error handling in UI

The API returns RFC 9457 problem details ([ADR-0015](adr/0015-api-error-contract.md)). Field errors (`errors`) render under their input; everything else renders in the global banner. Fallback message for unexpected failures: "Algo deu errado. Tente novamente."

## Do not

- Add `shadow-*` classes other than `shadow-none`.
- Use colors outside `slate`, `orange` and `red`, except the semantic `emerald` and `amber` described in Finance screens.
- Use a size under `min-h-11` for anything clickable.
- Write user-facing text in English.
- Add custom fonts, images or any third-party asset.
