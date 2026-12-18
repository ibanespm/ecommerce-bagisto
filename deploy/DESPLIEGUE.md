# Despliegue en servidor Ubuntu (Docker + Nginx + HTTPS)

Todo se hace con **un solo script**: `deploy/sumaq.sh`. Ejecútalo sin argumentos para ver
la ayuda. Arquitectura y medidas de seguridad: [docs/ARQUITECTURA.md](../docs/ARQUITECTURA.md).

| Comando | Dónde | Qué hace |
|---|---|---|
| `sudo bash deploy/sumaq.sh instalar` | servidor, 1 vez | Nginx, Certbot, ufw, fail2ban, swap, actualizaciones automáticas, respaldo diario |
| `bash deploy/sumaq.sh desplegar` | servidor | Respaldo → build → `composer install` → migraciones → cachés → reinicio → tienda |
| `bash deploy/sumaq.sh actualizar` | servidor | `git pull` + `desplegar` |
| `bash deploy/sumaq.sh respaldo` | servidor | BD + imágenes en `respaldos/AAAA-MM-DD_HHMM/` (se borran a los 14 días) |
| `bash deploy/sumaq.sh importar` | servidor, 1 vez | Carga los datos exportados de la PC (**reemplaza la BD**) |
| `bash deploy/sumaq.sh estado` / `logs [servicio]` | servidor | Diagnóstico |
| `bash deploy/sumaq.sh artisan <comando>` | servidor | `php artisan` como www-data |
| `bash deploy/sumaq.sh nginx` | servidor (sudo) | Reinstala la config de Nginx (ver nota tras el paso B6) |
| `bash deploy/sumaq.sh exportar` | PC (Git Bash) | Exporta BD e imágenes de desarrollo a `deploy/respaldo/` |


Datos de este proyecto:

| Dato | Valor |
|---|---|
| Tienda | `https://sumaqimport.digital` (y `www`) |
| Admin / API / imágenes | `https://admin.sumaqimport.digital` |
| Repositorio | `https://github.com/ibanespm/ecommerce-bagisto.git` |
| Usuario del servidor | `sumaq` (con sudo; **no se trabaja como root**) |
| Carpeta del proyecto | `/home/sumaq/sumaq` |

## Requisitos

- Servidor **nuevo** con Ubuntu 24.04 LTS (o 22.04), mínimo 2 vCPU, 4 GB de RAM y 40 GB de disco.
- Acceso como `root` (o el usuario inicial que da el proveedor) y la IP pública del servidor.
- DNS en el panel del dominio, registros tipo **A** hacia la IP del servidor:

  | Nombre | Tipo | Valor |
  |---|---|---|
  | `@` (sumaqimport.digital) | A | IP del servidor |
  | `www` | A | IP del servidor |
  | `admin` | A | IP del servidor |

  Comprobar desde la PC: `nslookup admin.sumaqimport.digital` debe devolver la IP del servidor.
- El hosting y el dominio están a nombre del cliente.

En los comandos, `IP` es la IP pública del servidor. Las líneas que empiezan con `#` son comentarios.

---

# Parte A — Preparar el servidor nuevo (una sola vez)

### A1. Entrar como root y actualizar

Desde la PC (PowerShell o Git Bash):

```bash
ssh root@IP
```

En el servidor:

```bash
apt update && apt upgrade -y
timedatectl set-timezone America/Lima
hostnamectl set-hostname sumaq
reboot            # si la actualización instaló un kernel nuevo; luego volver a entrar con ssh root@IP
```

### A2. Crear el usuario de trabajo

```bash
adduser sumaq                 # pide una contraseña (se usa para sudo): larga y guardada en un gestor
usermod -aG sudo sumaq        # permisos de administrador con sudo
```

### A3. Acceso por llave SSH (en lugar de contraseña)

En la **PC**, si aún no tienes llave:

```bash
ssh-keygen -t ed25519 -C "pc-desarrollo"      # Enter a todo (o ponle frase de paso)
```

Copiar la llave pública al servidor.

PowerShell:

```powershell
type $env:USERPROFILE\.ssh\id_ed25519.pub | ssh sumaq@IP "mkdir -p ~/.ssh && chmod 700 ~/.ssh && cat >> ~/.ssh/authorized_keys && chmod 600 ~/.ssh/authorized_keys"
```

Git Bash: `ssh-copy-id sumaq@IP`

Probar en **otra terminal** (sin cerrar la de root): `ssh sumaq@IP` debe entrar sin pedir la contraseña del usuario.

### A4. Cerrar el acceso por contraseña y de root

Sólo después de confirmar que `ssh sumaq@IP` funciona con llave. En el servidor (como root):

```bash
cat > /etc/ssh/sshd_config.d/99-sumaq.conf <<'EOF'
PermitRootLogin no
PasswordAuthentication no
KbdInteractiveAuthentication no
EOF
sshd -t && systemctl reload ssh
```

Desde ahora se entra siempre con `ssh sumaq@IP` y se usa `sudo` para tareas de administrador.
Si el proveedor tiene un archivo `/etc/ssh/sshd_config.d/50-cloud-init.conf` con
`PasswordAuthentication yes`, cambiarlo a `no`.

### A5. Firewall básico

```bash
ssh sumaq@IP
sudo ufw allow OpenSSH
sudo ufw --force enable
sudo ufw status            # 80 y 443 los abre el paso B3
```

### A6. Instalar Docker (repositorio oficial)

```bash
# Quitar paquetes viejos o no oficiales, si existieran
for p in docker.io docker-doc docker-compose docker-compose-v2 podman-docker containerd runc; do sudo apt-get remove -y $p 2>/dev/null; done

# Repositorio oficial de Docker
sudo apt-get update
sudo apt-get install -y ca-certificates curl git
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "${UBUNTU_CODENAME:-$VERSION_CODENAME}") stable" \
  | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null

# Docker Engine + Compose
sudo apt-get update
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo systemctl enable --now docker
```

Configuración del demonio (logs rotados y contenedores que siguen vivos si Docker se reinicia):

```bash
sudo tee /etc/docker/daemon.json > /dev/null <<'EOF'
{
  "log-driver": "json-file",
  "log-opts": { "max-size": "10m", "max-file": "5" },
  "live-restore": true
}
EOF
sudo systemctl restart docker
```

Permitir que `sumaq` use Docker sin `sudo` y comprobar:

```bash
sudo usermod -aG docker sumaq
exit                         # salir y volver a entrar para que tome el grupo
ssh sumaq@IP
docker run --rm hello-world  # debe mostrar "Hello from Docker!"
docker compose version
```

> El grupo `docker` equivale a permisos de root: sólo el usuario `sumaq` debe pertenecer a él.

### A7. Carpetas y código

Todo el proyecto vive en `/home/sumaq/sumaq`:

```bash
cd ~
git clone https://github.com/ibanespm/ecommerce-bagisto.git sumaq
cd sumaq
mkdir -p deploy/respaldo     # aquí se suben los datos exportados de la PC (paso B2)
chmod 700 deploy/respaldo
```

Estructura en el servidor:

```
/home/sumaq/sumaq/
├── .env                    secretos de producción (permisos 600, NO va a git)
├── backend/                Bagisto; backend/.env lo crea el script (640)
│   └── storage/app/public  imágenes subidas desde el admin
├── frontend/               tienda Next.js
├── deploy/
│   ├── sumaq.sh            script de despliegue
│   └── respaldo/           datos traídos de la PC (sólo para la primera carga)
└── respaldos/              respaldos automáticos (700), los crea el script
```

La base de datos y Redis no están en esta carpeta: viven en volúmenes de Docker
(`docker volume ls` → `sumaq_db-data`, `sumaq_redis-data`).

> **Si el repositorio pasa a ser privado**: crear una llave de sólo lectura en el servidor
> (`ssh-keygen -t ed25519 -f ~/.ssh/github_sumaq -N ""`), pegar `~/.ssh/github_sumaq.pub` en
> GitHub → repositorio → *Settings → Deploy keys* (sin permiso de escritura), y clonar con
> `GIT_SSH_COMMAND="ssh -i ~/.ssh/github_sumaq" git clone git@github.com:ibanespm/ecommerce-bagisto.git sumaq`
> y luego `git config core.sshCommand "ssh -i ~/.ssh/github_sumaq"` dentro de la carpeta.

### A8. Configuración (`.env`)

```bash
cd ~/sumaq
cp .env.production.example .env
chmod 600 .env
openssl rand -base64 32      # copiar el resultado para NEXTAUTH_SECRET
openssl rand -base64 24      # una para DB_PASSWORD y otra distinta para DB_ROOT_PASSWORD
nano .env
```

Completar: `DB_PASSWORD`, `DB_ROOT_PASSWORD`, `STOREFRONT_KEY` (la de desarrollo, de
`frontend/.env.local`) y `NEXTAUTH_SECRET`. Los dominios ya vienen puestos.
Guardar con `Ctrl+O`, `Enter`, salir con `Ctrl+X`. Guarda una copia de estas claves en un
gestor de contraseñas.

---

# Parte B — Instalar la tienda

### B1. En tu PC: exportar los datos de desarrollo

Con Docker encendido (`docker compose start`), en Git Bash, en la carpeta del proyecto:

```bash
bash deploy/sumaq.sh exportar
```

Anota también la línea `APP_KEY=` de `backend/.env` (se usa en B4).

### B2. Subir los datos al servidor

Desde la PC:

```bash
scp deploy/respaldo/* sumaq@IP:~/sumaq/deploy/respaldo/
```

### B3. Nginx, Certbot, fail2ban, swap y respaldo diario

En el servidor:

```bash
cd ~/sumaq
sudo bash deploy/sumaq.sh instalar
```

Instala Nginx, Certbot, fail2ban y actualizaciones automáticas, abre 80/443 en el firewall,
crea 2 GB de swap, publica la configuración de Nginx y programa el respaldo diario.
Docker ya está instalado (A6), así que lo salta.

### B4. Backend y datos

```bash
bash deploy/sumaq.sh desplegar      # crea backend/.env; la tienda se salta hasta tener SSL
nano backend/.env                   # reemplazar APP_KEY= por la de desarrollo (B1)
docker compose -f docker-compose.prod.yml restart app queue scheduler
bash deploy/sumaq.sh importar       # escribe SI
```

### B5. HTTPS

Requiere que los tres registros DNS ya apunten al servidor.

```bash
sudo certbot --nginx -d sumaqimport.digital -d www.sumaqimport.digital -d admin.sumaqimport.digital
```

Pide un correo (avisos de vencimiento) y aceptar los términos. Certbot instala el
certificado, redirige http→https y lo renueva solo (`systemctl list-timers | grep certbot`).

### B6. Tienda

```bash
bash deploy/sumaq.sh desplegar
bash deploy/sumaq.sh estado         # todos los servicios en "running"/"healthy"
```

Revisa `https://sumaqimport.digital` y `https://admin.sumaqimport.digital/admin`.
Después puedes borrar los datos de la primera carga: `rm deploy/respaldo/*`.

> **Nginx y Certbot**: Certbot modifica `/etc/nginx/sites-available/sumaq.conf`. Si luego
> cambias `deploy/nginx/sumaq.conf`, aplica el cambio editando el archivo del servidor
> (`sudo nano …`, `sudo nginx -t && sudo systemctl reload nginx`). Si usas
> `sudo bash deploy/sumaq.sh nginx`, vuelve a correr el comando de Certbot del paso B5.

## Actualizaciones

```bash
bash deploy/sumaq.sh actualizar
```

Hace respaldo automático antes de tocar nada (requisito del contrato). Los datos (productos,
banners, precios) se editan en el admin de producción: **no** vuelvas a correr `importar`.

## Respaldos y restauración

- Automático: todos los días a las 03:30 (`/etc/cron.d/sumaq`) y antes de cada despliegue.
- Ubicación: `~/sumaq/respaldos/` (permisos 700). Cambiar la retención: `RESPALDO_DIAS=30 bash deploy/sumaq.sh respaldo`.
- **Copiarlos fuera del servidor** (contienen datos personales de clientes, Ley 29733):
  `scp -r usuario@IP:~/sumaq/respaldos ./respaldos-servidor` o un almacenamiento externo cifrado.

Restaurar un respaldo:

```bash
cp respaldos/AAAA-MM-DD_HHMM/* deploy/respaldo/
bash deploy/sumaq.sh importar
```

## Lista de verificación de seguridad

- [ ] `.env` con contraseñas largas y distintas (BD, root de BD, `NEXTAUTH_SECRET`).
- [ ] SSH sólo con llave: en `/etc/ssh/sshd_config` → `PasswordAuthentication no`, `PermitRootLogin no`; `sudo systemctl reload ssh`.
- [ ] Usuario admin de Bagisto con contraseña fuerte; borrar o cambiar el admin de ejemplo.
- [ ] Si la oficina tiene IP fija, restringir `/admin` (bloque `location /admin` en Nginx).
- [ ] `https://admin.sumaqimport.digital/api/graphiql` y `/api/docs` deben dar 404.
- [ ] Límite de la storefront key ≥ 1000/min (Admin → Configuración → Storefront keys).
- [ ] Probar una restauración de respaldo al menos una vez.

## Comandos útiles

```bash
bash deploy/sumaq.sh estado
bash deploy/sumaq.sh logs frontend          # o app, web, queue, scheduler, db
bash deploy/sumaq.sh artisan optimize:clear
bash deploy/sumaq.sh artisan indexer:index --mode=full
docker compose -f docker-compose.prod.yml restart frontend
```

## Pendientes antes de abrir al público

- Configurar el correo SMTP real en el admin (Configuración → Correo).
- Cambiar los datos de contacto, WhatsApp y redes de relleno (Configuración → Temas).
- Quitar los precios especiales y reseñas de prueba.
- Integración de **PayU Perú** (el paquete PayU incluido es PayU India; ver ARQUITECTURA).
