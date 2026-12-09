# Krypto-Inventar

Stand: 09.12.2026. Eigene Kryptografie nur an einer Stelle: das Spielzeug-Zahlenschloss der Schatzkiste auf der Startseite (`js/chest.js`). Sonst keine eigenen Signaturen, Tokens oder Schlüssel. Nur HTTPS über Cloudflare. Keine Schlüsselwerte, kein Code des Schlosses und keine Konto-IDs in dieser Datei.

| Stelle (Datei oder Dienst) | Verfahren | Zweck | quantenfest? | Plan bis 2030 |
|---|---|---|---|---|
| Auslieferung über Cloudflare Workers (satoshisgrid.com, statische Dateien) | TLS (Schlüsselaustausch und Zertifikate durch Cloudflare) | Transportverschlüsselung | teilweise: Der Schlüsselaustausch ist nicht quantenfest, Zertifikate (RSA/ECDSA) auch nicht | hängt vom Anbieter ab (Cloudflare) |
| `js/chest.js` (WebCrypto im Browser) | PBKDF2-SHA-256 (150.000 Runden) und AES-256-GCM | Brief in der Schatzkiste; nur die richtige sechsstellige Kombination öffnet ihn (die Tierkarten verraten sie). Ein Spiel, kein Schutz: eine Million Möglichkeiten sind durchprobierbar, der Text steht zudem in der Git-Geschichte | ja (AES-256, SHA-256) | keiner nötig |
| `_headers` (CSP `script-src`) | SHA-256 | Hashes der zwei Inline-Skripte | ja (SHA-256) | keiner nötig |
| `tests/smoke.mjs` (`node:crypto`, `createHash`) | SHA-256 | Prüft, dass die CSP-Hashes zu den Inline-Skripten passen | ja | keiner nötig |
| `.github/workflows/dl360.yml` (`github.token`) | GitHub-Token, Übertragung per HTTPS | Siegelbild abgleichen und committen | hängt vom Anbieter ab (GitHub) | hängt vom Anbieter ab |
| mempool.space und Ersatzquelle mempool.emzy.de (HTTPS und WebSocket `wss`), Binance, CoinGecko | TLS | Abruf von Daten im Browser | nicht quantenfest (Anbieter) | hängt vom Anbieter ab |

Sofort zu beheben: nichts. MD5, SHA-1, DES und RC4 kommen im Projekt nicht vor (geprüft per Suche im Code, ohne `vendor/`). `Math.random()` dient nur Effekten (Kamerawackeln), nicht der Sicherheit.

Nicht quantenfest sind damit nur die Verfahren der Anbieter (TLS); eigene Stellen: 0 von 3.
