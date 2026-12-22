# Маскировка Hysteria2 под сайт Astra

Сайт Astra (`Angular` + `FastAPI`) работает как полноценная открытая веб-страница для любого посетителя, а тот же сервер на том же порту `443` одновременно является VPN-сервером **Hysteria2**.

## Как это устроено

- **VPN-клиенты** подключаются к Hysteria2 по QUIC (`UDP 443`) со своим паролем. Их трафик Hysteria2 пересылает напрямую (`direct`).
- **Любой другой запрос** (браузер без VPN, бот, сканер, `curl`) попадает в **masquerade** — встроенный в Hysteria2 обратный прокси. Он перенаправляет HTTP-запрос на наш FastAPI (`http://127.0.0.1:8000`), который отдаёт собранный Angular-сайт и принимает заявки `/api/contact`.
- **`listenHTTPS: :443` + `listenHTTP: :80` + `forceHTTPS: true`** в конфиге Hysteria2 означают, что сайт открывается не только через HTTP/3, но и обычным HTTPS по TCP/443 — отдельный Nginx или Caddy не нужны.
- Сертификат Let's Encrypt выписывает и автоматически продлевает сам Hysteria2 (`acme`, проверка TLS-ALPN-01 по TCP/443).

> **Важно:** не включайте `obfs` (Salamander / Gecko), если нужна живая маскировка сайта. По документации Hysteria2 обфускация делает сервер несовместимым с обычным HTTP/3, и маскировка сайта перестанет работать.

## Что нужно заранее

1. **VPS на Ubuntu 22.04/24.04 или Debian 12** с публичным IP и root-доступом.
2. **Домен** (например `astra-example.com`), A-запись которого указывает на IP VPS (если есть AAAA — тоже должна указывать на правильный IPv6 VPS, иначе ACME и браузеры будут идти не туда).
3. Открытые порты в панели хостинга (Security Group / Cloud Firewall):
   - `TCP 80` — редирект на HTTPS;
   - `TCP 443` — сайт для обычных браузеров и ACME-сертификат;
   - `UDP 443` — сам протокол Hysteria2 (и HTTP/3).

## Установка одной командой на сервере

Залейте папку проекта на сервер (с вашей Windows-машины, из папки `Astra`):

```powershell
# через scp (OpenSSH встроен в Windows)
scp -r . root@IP_СЕРВЕРА:/root/astra-src
```

Затем на самом сервере по SSH:

```bash
cd /root/astra-src
bash deploy/setup.sh astra-example.com your@email.com
# или сразу задайте свой пароль VPN третьим аргументом:
# bash deploy/setup.sh astra-example.com your@email.com "МойСекретныйПароль"
```

Скрипт сам:
- установит `python3-venv`, Node.js 22 и Hysteria2 (официальный установщик `get.hy2.sh`);
- скопирует проект в `/opt/astra`, соберёт Angular и создаст `.venv` с FastAPI;
- пропишет пароль и домен в `/etc/hysteria/config.yaml`;
- запустит два сервиса: `astra-site.service` (FastAPI на `127.0.0.1:8000`, только loopback — снаружи недоступен) и `hysteria-server.service`;
- сохранит готовый клиентский конфиг в `/root/astra-client.yaml` и выведет ссылку-подключение `hysteria2://...`.

## Подключение клиентов

### 1. Официальный клиент Hysteria2 на Windows

1. Скачайте `hysteria-windows-amd64.exe` со страницы релизов `apernet/hysteria` на GitHub.
2. Заберите конфиг с сервера на Windows (в PowerShell):
   ```powershell
   scp root@IP_СЕРВЕРА:/root/astra-client.yaml .\config.yaml
   ```
3. Положите `config.yaml` в одну папку с `hysteria-windows-amd64.exe` и запустите exe (он сам ищет `config.yaml` рядом с собой).
4. Появятся локальные прокси:
   - SOCKS5: `127.0.0.1:10808`
   - HTTP: `127.0.0.1:10809`

Для системного прокси можно включить HTTP-прокси в настройках Windows или поставить расширение браузера ZeroOmega на `127.0.0.1:10808` (SOCKS5). Для TUN-режима (VPN для всей системы без настройки прокси) используйте **Hiddify**, **Throne (Nekoray)** или **v2rayN** с ядром Hysteria2 — импортируйте выведенную скриптом ссылку `hysteria2://...`.

### 2. Проверка маскировки

С обычной сети без VPN:

```bash
# Должен вернуть HTML нашего Angular-сайта и 200 OK
curl -I https://astra-example.com/
curl -s https://astra-example.com/ | head -n 10

# Проверка через HTTP/3 (HTTP/3 маскировка Hysteria2 напрямую):
# в Chrome закройте все окна и запустите:
# chrome.exe --origin-to-force-quic-on=astra-example.com:443
# Затем откройте https://astra-example.com/
```

## Управление и логи на сервере

```bash
# Статус и логи сайта (FastAPI)
systemctl status astra-site
journalctl -u astra-site -f

# Статус и логи VPN (Hysteria2)
systemctl status hysteria-server
journalctl -u hysteria-server -f

# После правок сайта: пересобрать Angular и перезапустить backend
cd /opt/astra
npm --prefix frontend run build
systemctl restart astra-site

# После смены пароля в /etc/hysteria/config.yaml:
systemctl restart hysteria-server
```

## Безопасность

- FastAPI слушает только `127.0.0.1:8000` — напрямую с интернета до него не достучаться, только через Hysteria2.
- В маскировочном режиме systemd-юнит выставляет `ASTRA_EXPOSE_DOCS=0`, поэтому Swagger UI и схема OpenAPI отключены (`/docs`, `/redoc`, `/openapi.json` отдают обычный HTML сайта, без информации об API). Локально в `npm run dev` документация работает как прежде.
- Используйте длинный случайный пароль VPN (`setup.sh` генерирует криптостойкий сам, если не передать третий аргумент) и включите двухфакторную защиту / SSH-ключи на VPS.
