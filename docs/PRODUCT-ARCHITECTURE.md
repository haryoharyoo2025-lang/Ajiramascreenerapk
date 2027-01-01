# AJIRAMA SCREENER PRO — Product & Engineering Blueprint

## Project direction
A new unified BEI research application, built by consolidating the existing Ajirama Screener and Analisa Technical Pro capabilities. This branch is the isolated integration line; the original main branches remain unchanged.

## Design system
- Brand: AJIRAMA SCREENER PRO
- Visual direction: Premium Black & Champagne Gold
- Information density: Balanced
- Canvas: deep charcoal, restrained navy undertone, subtle borders
- Accent: champagne gold for brand, selected navigation and premium highlights
- Semantic colors: emerald for bullish/positive, muted red for bearish/negative, cool grey for neutral
- Charts: compact labels, thin indicator strokes, low visual clutter, readable mobile touch targets
- Responsive: mobile-first Android layout with desktop multi-column workspace

## Product modules
1. Market overview: exchange session state, benchmark context, breadth and data freshness.
2. Equity screener: issuer master, filters, saved screens and ranked results.
3. Technical workspace: OHLCV candlesticks, volume, MA20/50/200, EMA, Bollinger Bands, VWAP, RSI, MACD, Stochastic and Aroon.
4. Market structure: BOS, CHoCH, EQH/EQL, support/resistance and automatically detected chart patterns.
5. Flow radar: Big Money estimate, Smart Money/accumulation estimate and distribution/exit estimate. Clearly label these as price-volume estimates unless verified broker/order-flow data is connected.
6. Fundamental & valuation: financial quality, sector comparison, multi-method fair value and valuation risk.
7. Quant intelligence: explainable multi-factor score, fresh MA20 breakout, early trend change, false-breakout checks, risk/reward and alert conditions.
8. Issuer detail: chart, technical structure, fundamentals, valuation, risk and data provenance in one page.

## Retain from existing applications
- Issuer master and BEI screener workflows from Ajirama Screener.
- Existing screener categories and price-volume radar, with clear estimate labels.
- Technical chart engine, OHLCV validation, timeframe support, indicators and pattern scan from Analisa Technical Pro.
- CSV import and configurable data-provider adapters where safe.

## Add
- Fresh MA20 breakout detection (newly crossed, not merely above MA20).
- Early accumulation/distribution and new-uptrend screens.
- Sector-relative valuation and multiple fair-value methods.
- False-breakout confirmation and multi-timeframe confluence.
- Corporate-action/calendar awareness and data-quality scoring.
- Explainable signal confidence and risk controls.

## Remove or avoid
- Synthetic/fabricated candles, volume or market signals.
- Duplicate indicators and redundant panels.
- Decorative widgets that do not support a research decision.
- Claims that price-volume heuristics identify specific brokers, institutions or bandar.
- Unverified real-time claims.

## Data integrity & security
- Every quote/candle set must carry provider, timestamp, interval and delayed/live/EOD status.
- Reject invalid OHLCV rows and deduplicate/sort timestamps.
- Never generate signals from empty, stale or synthetic data.
- API secrets stay server-side; browser keys are session-only only for development/testing.
- Yahoo Finance is a best-effort delayed fallback, not an official real-time IDX source.
- Production real-time or redistributable data requires an authorized/licensed provider and appropriate rights.

## Proposed architecture
- Presentation: responsive web app / Capacitor Android shell.
- Domain modules: screener, technical indicators, market structure, valuation, flow estimates, risk.
- Data adapters: provider-neutral OHLCV and fundamental-data contracts.
- Cache/scheduler: server-side cache, exchange calendar, retries/backoff and freshness monitor.
- Persistence: saved screens, watchlists, alerts and user preferences.
- Tests: unit tests for indicators and pattern rules; fixtures for provider normalization; integration tests for stale/missing feeds.

## Integration sequence
1. Preserve both original repositories and work only on this branch.
2. Map the current Ajirama data/screener modules and Analisa chart/indicator modules.
3. Define shared data contracts and normalize provider timestamps/volume.
4. Port the technical chart into the unified issuer workspace.
5. Unify navigation and apply the premium design system.
6. Add new screeners and explainable quant/risk logic.
7. Add tests, run build and verify Android/Web behavior.
8. Connect production data provider only after credentials, license and API contract are confirmed.

## Acceptance criteria
- No synthetic market data or unsupported live labels.
- Fresh MA20 breakout is based on a newly confirmed crossing.
- Every signal shows its rule explanation and source freshness.
- Technical and screener views use the same normalized OHLCV series.
- Mobile layout is legible without oversized chart labels.
- Original repositories remain intact; integration work is reviewable in this branch.


## Implementation status — 2027-01-01

### Implemented on this branch
- Added `ajirama-intelligence.js`, a deterministic OHLCV analysis module with candle validation, duplicate-timestamp normalization, SMA/RSI/ATR calculations, confirmed swing pivots, BOS/CHoCH, EQH/EQL candidates, simple triangle/range-contraction candidates, volume-ratio confirmation, and ATR-based reference levels.
- Connected the engine to the issuer detail view and added a compact Market Structure panel.
- Added Node.js unit tests and a GitHub Actions test workflow.
- Added the engine to the service-worker app-shell cache and incremented the cache version.

### Important limits
- Pattern labels are candidate detections, not guaranteed formations; they require visual review and more fixtures before production use.
- The engine does not identify brokers, bandar, institutions, or order flow. Existing radar remains a price-volume proxy.
- ATR stop/target levels are mechanical reference levels, not personalized trade instructions.
- This change does not yet add licensed live IDX data, scheduled server-side refresh, fundamentals provider, backtesting, push alerts, or a full multi-timeframe confluence engine.
- GitHub Actions run #3 passed: JavaScript syntax checks and OHLCV engine unit tests both succeeded. Android build/device testing remains outstanding.
