# dza.ba — Bilingual Localization Guidelines (EN / BS)

## 1. Supported Languages
- **English (`en`)**
- **Bosnian (`bs`)** — Latin script with full diacritics (`č, ć, đ, š, ž`, `Č, Ć, Đ, Š, Ž`). Never substitute `c`, `d`, `s`, `z` for diacritics.

## 2. Core Rules
1. **Zero Hardcoded Strings:** Every user-facing string (labels, buttons, placeholders, validation errors, toast notifications, empty states, page titles) must use `react-i18next` (`t('namespace:key')`).
2. **Simultaneous Updates:** Whenever a key is added, renamed, or removed in `en`, the exact same change must be made in `bs` in the same task.
3. **Database Values vs. Display Labels:** Store canonical machine-readable keys in the database (e.g., `type: 'need' | 'offer'`, `kind: 'goods' | 'service'`, `category: 'clothing'`, `region: 'sarajevo_canton'`) and translate them in the UI via `i18next`.
4. **User-Generated Content:** Listing titles and descriptions are written by users in whichever language they choose; the UI chrome, categories, regions, and statuses always render in the viewer's selected language.

## 3. Domain Glossary (Baseline)
| English (`en`) | Bosnian (`bs`) | Notes |
| :--- | :--- | :--- |
| Need / Request | Potražnja / Potrebno | Someone seeking goods or services |
| Offer / Donation | Ponuda / Poklanjam | Someone donating goods or services |
| Goods | Roba / Stvari | Physical items |
| Services | Usluge | Non-physical help (tutoring, repairs, transport, etc.) |
| Individual | Pojedinac | Personal account |
| Organization | Organizacija | NGO, charity, community group |
| Region / Canton | Regija / Kanton | Geographic filter in BiH |
| Free | Besplatno / Džaba | Core ethos of `dza.ba` |
| Active | Aktivno | Open listing |
| Fulfilled | Ispunjeno / Završeno | Exchange completed |

## 4. Key Naming Conventions
Use structured, semantic nested keys (not raw English sentences):
- `common.actions.save`, `common.actions.cancel`, `common.actions.delete`
- `auth.login.title`, `auth.register.accountType`
- `listings.types.need`, `listings.types.offer`
- `listings.filters.region`, `listings.filters.category`
- `errors.upload.fileTooLarge`
