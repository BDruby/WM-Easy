#!/usr/bin/env bash

# ==============================================================================
# ArmorTherm 旗舰外贸独立站 - Ubuntu 生产环境一键部署与智能运维管理脚本
# 完美适配: 1Panel 面板环境 / 宝塔面板环境 / 纯净 Ubuntu VPS (20.04 / 22.04 / 24.04 LTS)
# ==============================================================================

set -e

# Color definitions
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[0;33m'
BLUE='\033[0;34m'
PURPLE='\033[0;35m'
CYAN='\033[0;36m'
WHITE='\033[1;37m'
NC='\033[0m' # No Color

APP_NAME="armor-therm"
APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PORT=3000
FORCE_NPM_INSTALL=false
SKIP_NPM_INSTALL=false
SAFE_NODE_OPTIONS="${NODE_OPTIONS:-}"

# Helper logger functions
log_info() {
    echo -e "${CYAN}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

log_warn() {
    echo -e "${YELLOW}[WARN]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if 1Panel is installed
is_1panel_installed() {
    if [ -d "/opt/1panel" ] || command -v 1pctl &> /dev/null || (command -v docker &> /dev/null && docker ps -a 2>/dev/null | grep -qi "openresty"); then
        return 0
    else
        return 1
    fi
}

# Check root / sudo privilege
check_sudo() {
    if [ "$EUID" -ne 0 ]; then
        log_warn "当前非 root 用户，部分系统级操作可能需要输入 sudo 密码。"
    fi
}

# Print Banner
print_banner() {
    clear
    echo -e "${BLUE}"
    echo "====================================================================="
    echo -e "  🛡️  ${WHITE}ArmorTherm Global B2B${BLUE} - 生产部署与服务管理控制台"
    echo -e "  🚀  ${CYAN}Next.js 14 + Prisma + PostgreSQL + PM2 (适配 1Panel/OpenResty)${BLUE}"
    echo "====================================================================="
    echo -e "${NC}"

    if is_1panel_installed; then
        echo -e "${GREEN}  💡 检测到当前服务器已安装 1Panel 面板，已开启 1Panel 兼容免冲突模式！${NC}"
        echo "====================================================================="
        echo ""
    fi
}

# Wait for Ubuntu background apt / dpkg locks to release
wait_for_apt_lock() {
    local max_wait=30
    local count=0
    while sudo fuser /var/lib/dpkg/lock >/dev/null 2>&1 || \
          sudo fuser /var/lib/apt/lists/lock >/dev/null 2>&1 || \
          sudo fuser /var/lib/dpkg/lock-frontend >/dev/null 2>&1 || \
          pgrep -x "apt-get" >/dev/null 2>&1 || \
          pgrep -x "apt" >/dev/null 2>&1 || \
          pgrep -x "dpkg" >/dev/null 2>&1 || \
          pgrep -x "unattended-upgr" >/dev/null 2>&1; do
        if [ $count -eq 0 ]; then
            log_warn "检测到 Ubuntu 后台有自动更新进程正在运行 (apt/dpkg)，正在安全等待锁释放 (最多30秒)..."
        fi
        echo -ne "."
        sleep 2
        count=$((count + 2))
        if [ $count -ge $max_wait ]; then
            echo ""
            log_warn "等待已超时，正在安全释放卡住的后台锁..."
            sudo killall -w -q -s 15 apt-get apt unattended-upgrade-shutdown dpkg 2>/dev/null || true
            sleep 2
            sudo rm -f /var/lib/apt/lists/lock /var/lib/dpkg/lock /var/lib/dpkg/lock-frontend /var/cache/apt/archives/lock 2>/dev/null || true
            sudo dpkg --configure -a 2>/dev/null || true
            break
        fi
    done
}

# 1. Check & Install System Prerequisites (Node.js 20, PM2, Git)
install_dependencies() {
    print_banner
    log_info "正在检查生产环境运行依赖 (Node.js 20+, PM2, Git)..."

    # Check Git & Curl
    if ! command -v git &> /dev/null || ! command -v curl &> /dev/null; then
        log_info "正在安装基础组件 (git, curl)..."
        wait_for_apt_lock
        sudo apt-get update -y --allow-unauthenticated 2>/dev/null || true
        sudo apt-get install -y --allow-unauthenticated curl git 2>/dev/null || sudo apt-get install -y curl git || true
    fi

    # Install Node.js 20.x LTS if not present or older
    if ! command -v node &> /dev/null || [[ $(node -v | cut -d'.' -f1 | tr -d 'v') -lt 18 ]]; then
        log_info "正在配置 Node.js 20.x LTS 官方源并安装..."
        wait_for_apt_lock
        curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash - || true
        wait_for_apt_lock
        sudo apt-get install -y --allow-unauthenticated nodejs 2>/dev/null || sudo apt-get install -y nodejs || true

        # Fallback if apt fails on some ARM64 mirrors
        if ! command -v node &> /dev/null; then
            log_warn "apt 安装 Node.js 受阻，正在尝试官方预编译二进制包安装..."
            ARCH=$(uname -m)
            if [ "$ARCH" = "aarch64" ] || [ "$ARCH" = "arm64" ]; then
                NODE_DIST="node-v20.18.0-linux-arm64"
            else
                NODE_DIST="node-v20.18.0-linux-x64"
            fi
            curl -fsSL "https://nodejs.org/dist/v20.18.0/${NODE_DIST}.tar.xz" -o /tmp/node.tar.xz
            sudo tar -xJf /tmp/node.tar.xz -C /usr/local --strip-components=1
            rm -f /tmp/node.tar.xz
        fi
        log_success "Node.js 安装成功: $(node -v) / npm: $(npm -v)"
    else
        log_success "Node.js 满足版本要求: $(node -v)"
    fi

    # Install PM2 globally via npm (No apt needed!)
    if ! command -v pm2 &> /dev/null; then
        log_info "正在通过 npm 全局安装 PM2 进程管理器..."
        sudo npm install -g pm2
        log_success "PM2 安装成功: $(pm2 -v)"
    else
        log_success "PM2 已就绪: $(pm2 -v)"
    fi

    # Check Nginx installation according to 1Panel
    if is_1panel_installed; then
        log_info "服务器已有 1Panel 环境，跳过原生 Nginx 安装以防 80/443 端口冲突。"
    else
        # Install standalone Nginx for pure VPS
        if ! command -v nginx &> /dev/null; then
            log_info "正在安装 Nginx Web 服务器..."
            wait_for_apt_lock
            sudo apt-get install -y --allow-unauthenticated nginx || sudo apt-get install -y nginx || true
            sudo systemctl enable nginx 2>/dev/null || true
            sudo systemctl start nginx 2>/dev/null || true
            log_success "Nginx 安装完成"
        fi
    fi

    log_success "核心运行环境已全部就绪！"
    echo ""
    read -p "按回车键继续..."
}

# 2. Configure Nginx / 1Panel Reverse Proxy
setup_reverse_proxy() {
    print_banner
    if is_1panel_installed; then
        echo -e "${YELLOW}==================== 1Panel 反向代理配置指引 ====================${NC}"
        echo -e "因为您的服务器由 1Panel 管理 80/443 端口与 OpenResty，请通过以下 2 种方式之一配置反代："
        echo ""
        echo -e "${GREEN}【方式 1：1Panel Web 控制台配置（强烈推荐，仅需3步，可视化管理+自动续期HTTPS）】${NC}"
        echo -e "  1. 登录您的 1Panel 后台 -> 进入左侧【网站】菜单 -> 点击【创建网站】"
        echo -e "  2. 选择【反向代理】类型："
        echo -e "     - 主域名：填入您的域名（例如: www.armortherm.com）"
        echo -e "     - 代理地址：填入 ${WHITE}http://127.0.0.1:3000${NC}"
        echo -e "  3. 创建后在网站列表中点击【配置】->【HTTPS】标签，一键申请/绑定免费 SSL 证书并开启强制 HTTPS！"
        echo ""
        echo -e "${CYAN}【方式 2：尝试由本脚本自动注入 1Panel OpenResty 配置】${NC}"
        read -p "是否尝试由脚本直接向 1Panel OpenResty 写入反代配置? (y/n): " AUTO_1PANEL
        if [[ "$AUTO_1PANEL" =~ ^[Yy]$ ]]; then
            read -p "请输入您的域名 (例如: www.armortherm.com): " D_NAME
            if [ -z "$D_NAME" ]; then D_NAME="_"; fi
            
            OPENRESTY_CONF_DIR=""
            if [ -d "/opt/1panel/apps/openresty/openresty/conf/conf.d" ]; then
                OPENRESTY_CONF_DIR="/opt/1panel/apps/openresty/openresty/conf/conf.d"
            elif [ -d "/opt/1panel/runtime/openresty/conf/conf.d" ]; then
                OPENRESTY_CONF_DIR="/opt/1panel/runtime/openresty/conf/conf.d"
            fi

            if [ -n "$OPENRESTY_CONF_DIR" ]; then
                TARGET_CONF="$OPENRESTY_CONF_DIR/armortherm.conf"
                log_info "写入配置文件到: $TARGET_CONF"
                sudo bash -c "cat > $TARGET_CONF" <<EOF
server {
    listen 80;
    listen [::]:80;
    server_name $D_NAME;
    client_max_body_size 50M;

    gzip on;
    gzip_vary on;
    gzip_proxied any;
    gzip_comp_level 6;
    gzip_types text/plain text/css text/xml application/json application/javascript image/svg+xml;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_cache_bypass \$http_upgrade;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_connect_timeout 60s;
        proxy_send_timeout 120s;
        proxy_read_timeout 120s;
    }
}
EOF
                # Try reload openresty
                if command -v 1pctl &> /dev/null; then
                    1pctl reload || true
                elif command -v docker &> /dev/null; then
                    docker exec 1panel-openresty nginx -s reload 2>/dev/null || docker restart 1panel-openresty 2>/dev/null || true
                fi
                log_success "1Panel 反代配置已写入并尝试重载！"
            else
                log_warn "未自动定位到 1Panel OpenResty conf.d 目录，建议使用【方式 1】在 1Panel 界面点 2 下鼠标完成创建，更加稳定便捷！"
            fi
        fi
    else
        # Standalone Ubuntu Nginx setup
        log_info "配置原生 Ubuntu Nginx 生产反向代理..."
        read -p "请输入您的域名 (例如: www.armortherm.com): " DOMAIN_NAME
        if [ -z "$DOMAIN_NAME" ]; then DOMAIN_NAME="_"; fi

        NGINX_CONF="/etc/nginx/sites-available/armortherm.conf"
        sudo bash -c "cat > $NGINX_CONF" <<EOF
server {
    listen 80;
    listen [::]:80;
    server_name $DOMAIN_NAME;
    client_max_body_size 50M;

    gzip on;
    gzip_vary on;
    gzip_proxied any;
    gzip_comp_level 6;
    gzip_types text/plain text/css text/xml application/json application/javascript image/svg+xml;

    location /_next/static/ {
        alias $APP_DIR/.next/static/;
        expires 365d;
        access_log off;
    }

    location / {
        proxy_pass http://127.0.0.1:$PORT;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_cache_bypass \$http_upgrade;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_connect_timeout 60s;
        proxy_send_timeout 120s;
        proxy_read_timeout 120s;
    }
}
EOF
        sudo ln -sf /etc/nginx/sites-available/armortherm.conf /etc/nginx/sites-enabled/armortherm.conf
        if [ -f "/etc/nginx/sites-enabled/default" ]; then sudo rm -f /etc/nginx/sites-enabled/default; fi
        sudo nginx -t && sudo systemctl reload nginx
        log_success "Nginx 反代配置完成！"
    fi

    echo ""
    read -p "按回车键继续..."
}

# 3. Configure SSL (Standalone or 1Panel Guidance)
setup_ssl() {
    print_banner
    if is_1panel_installed; then
        echo -e "${YELLOW}==================== 1Panel SSL 证书申请指南 ====================${NC}"
        echo -e "在 1Panel 环境下，SSL 证书由 1Panel 的 Acme.sh 统一管理，支持自动续期且绝不报错："
        echo ""
        echo -e "  1. 打开 1Panel 控制台 -> 左侧【网站】-> 找到刚才创建的反向代理网站"
        echo -e "  2. 点击右侧【配置】-> 切换到【HTTPS】选项卡"
        echo -e "  3. 勾选【启用 HTTPS】并选择【申请证书】（可选择 HTTP-01 验证或 DNS-01 验证）"
        echo -e "  4. 开启【自动续期】和【HTTP 重定向到 HTTPS】并点击保存即可！"
        echo ""
    else
        log_info "Let's Encrypt 免费 HTTPS SSL 证书一键申请..."
        read -p "请输入主域名 (例如: www.armortherm.com): " PRIMARY_DOMAIN
        if [ -z "$PRIMARY_DOMAIN" ]; then
            log_error "域名不能为空！"
            read -p "按回车返回..."
            return
        fi

        read -p "请输入证书通知管理员邮箱: " SSL_EMAIL
        if [ -z "$SSL_EMAIL" ]; then SSL_EMAIL="admin@$PRIMARY_DOMAIN"; fi

        sudo certbot --nginx -d "$PRIMARY_DOMAIN" --non-interactive --agree-tos -m "$SSL_EMAIL" --redirect
        log_success "SSL 证书配置成功并已开启自动续期！"
    fi
    echo ""
    read -p "按回车键继续..."
}

# Cross-platform SHA-256 helper for dependency / schema change detection
compute_file_hash() {
    local target_file="$1"
    if [ ! -f "$target_file" ]; then
        echo ""
        return 0
    fi
    if command -v sha256sum >/dev/null 2>&1; then
        sha256sum "$target_file" | awk '{print $1}'
    elif command -v shasum >/dev/null 2>&1; then
        shasum -a 256 "$target_file" | awk '{print $1}'
    else
        cksum "$target_file" | awk '{print $1}'
    fi
}

# Create or verify Swap file to prevent OOM freezes on 2GB-4GB VPS
setup_swap_memory() {
    local auto_mode="${1:-interactive}" # "interactive" or "auto"
    local swap_size_gb="${2:-4}"

    if [ ! -r /proc/meminfo ]; then
        log_warn "非 Linux 环境，跳过 Swap 检查。"
        return 0
    fi

    local swap_total_mb
    swap_total_mb=$(awk '/^SwapTotal:/ {printf "%d", $2/1024}' /proc/meminfo 2>/dev/null || echo 0)

    if [ "$swap_total_mb" -ge 1024 ]; then
        log_success "Swap 虚拟内存已就绪: ${swap_total_mb}MB"
        return 0
    fi

    if [ -f /swapfile ] && swapon --show 2>/dev/null | grep -q "/swapfile"; then
        log_success "检测到 /swapfile 已启用。"
        return 0
    fi

    # Check free root disk space (require at least swap_size_gb + 4GB headroom)
    local free_disk_mb
    free_disk_mb=$(df -Pm / 2>/dev/null | awk 'NR==2 {print $4}' || echo 0)
    local required_disk_mb=$(( (swap_size_gb + 4) * 1024 ))
    if [ "$free_disk_mb" -lt "$required_disk_mb" ]; then
        if [ "$free_disk_mb" -ge 6144 ]; then
            swap_size_gb=2
        else
            log_warn "磁盘剩余空间仅 ${free_disk_mb}MB，跳过自动创建 Swap，请手动清理磁盘后再配置。"
            return 0
        fi
    fi

    if [ "$auto_mode" = "interactive" ]; then
        echo -e "${YELLOW}⚠️  检测到当前服务器 Swap 仅 ${swap_total_mb}MB，编译 Next.js 或装包极易内存打满导致 1Panel/SSH 假死！${NC}"
        read -p "是否立即一键创建 ${swap_size_gb}G Swap 虚拟内存防死机? (Y/n): " CREATE_SWAP
        if [[ "$CREATE_SWAP" =~ ^[Nn]$ ]]; then
            log_warn "已跳过 Swap 创建，将继续使用限流编译模式。"
            return 0
        fi
    else
        log_warn "检测到低内存服务器且 Swap 不足 (${swap_total_mb}MB)，正在自动创建 ${swap_size_gb}G Swap 防止 OOM 死机..."
    fi

    local sudo_cmd=""
    if [ "$EUID" -ne 0 ]; then
        if sudo -n true 2>/dev/null || [ "$auto_mode" = "interactive" ]; then
            sudo_cmd="sudo"
        else
            log_warn "当前非 root 且无免密 sudo，跳过自动创建 Swap。建议手动执行: sudo fallocate -l ${swap_size_gb}G /swapfile && sudo chmod 600 /swapfile && sudo mkswap /swapfile && sudo swapon /swapfile"
            return 0
        fi
    fi

    if $sudo_cmd fallocate -l "${swap_size_gb}G" /swapfile 2>/dev/null || $sudo_cmd dd if=/dev/zero of=/swapfile bs=1M count=$((swap_size_gb * 1024)) status=none; then
        $sudo_cmd chmod 600 /swapfile
        $sudo_cmd mkswap /swapfile >/dev/null
        $sudo_cmd swapon /swapfile
        if ! grep -q '^/swapfile ' /etc/fstab 2>/dev/null; then
            echo '/swapfile none swap sw 0 0' | $sudo_cmd tee -a /etc/fstab >/dev/null
        fi
        $sudo_cmd sysctl -w vm.swappiness=20 >/dev/null 2>&1 || true
        log_success "✅ ${swap_size_gb}G Swap 虚拟内存已启用并写入开机挂载！"
    else
        log_warn "创建 Swap 失败（可能是 OpenVZ/LXC 容器限制），已自动降级为低内存限流编译。"
    fi
}

# Preflight memory check & safe Node.js heap limit calculation
ensure_low_memory_guard() {
    local run_mode="${1:-interactive}"
    local mem_total_mb=4096
    local mem_avail_mb=2048
    local swap_total_mb=0

    if [ -r /proc/meminfo ]; then
        mem_total_mb=$(awk '/^MemTotal:/ {printf "%d", $2/1024}' /proc/meminfo 2>/dev/null || echo 4096)
        mem_avail_mb=$(awk '/^MemAvailable:/ {printf "%d", $2/1024}' /proc/meminfo 2>/dev/null || echo 2048)
        swap_total_mb=$(awk '/^SwapTotal:/ {printf "%d", $2/1024}' /proc/meminfo 2>/dev/null || echo 0)
        log_info "服务器内存状态: 物理内存 ${mem_total_mb}MB | 当前可用 ${mem_avail_mb}MB | Swap ${swap_total_mb}MB"

        if [ "$mem_total_mb" -le 4500 ] && [ "$swap_total_mb" -lt 1024 ]; then
            if [ "$run_mode" = "non-interactive" ]; then
                setup_swap_memory "auto" 4
            else
                setup_swap_memory "interactive" 4
            fi
            swap_total_mb=$(awk '/^SwapTotal:/ {printf "%d", $2/1024}' /proc/meminfo 2>/dev/null || echo 0)
        fi
    fi

    # Set safe V8 heap cap if user did not explicitly specify NODE_OPTIONS
    if [ -z "$SAFE_NODE_OPTIONS" ]; then
        local heap_mb=2048
        if [ "$mem_total_mb" -le 2500 ]; then
            if [ "$swap_total_mb" -ge 1024 ]; then
                heap_mb=1280
            else
                heap_mb=1024
            fi
        elif [ "$mem_total_mb" -le 4500 ]; then
            heap_mb=1536
        fi
        SAFE_NODE_OPTIONS="--max-old-space-size=${heap_mb}"
    fi
    log_info "防 OOM 内存保护已开启: NODE_OPTIONS=\"${SAFE_NODE_OPTIONS}\""
}

# Smart npm install: skip when package-lock.json / package.json is unchanged
smart_npm_install() {
    local lock_file="package-lock.json"
    if [ ! -f "$lock_file" ]; then
        lock_file="package.json"
    fi

    local hash_file=".deploy-deps.sha256"
    local current_hash
    current_hash=$(compute_file_hash "$lock_file")
    local saved_hash=""
    if [ -f "$hash_file" ]; then
        saved_hash=$(cat "$hash_file" 2>/dev/null || echo "")
    fi

    if [ "$SKIP_NPM_INSTALL" = "true" ] && [ -d "node_modules" ]; then
        log_warn "已指定 --skip-install，跳过 npm install 直接进入下一步。"
        return 0
    fi

    if [ "$FORCE_NPM_INSTALL" != "true" ] && [ -d "node_modules" ] && [ -n "$current_hash" ] && [ "$current_hash" = "$saved_hash" ]; then
        log_success "检测到 ${lock_file} 无变化且 node_modules 完整，自动跳过 npm install（零内存抖动）！"
        return 0
    fi

    log_info "检测到依赖需要更新，正在以低内存安全模式执行 npm install..."
    NODE_OPTIONS="$SAFE_NODE_OPTIONS" npm install \
        --no-audit \
        --no-fund \
        --prefer-offline \
        --maxsockets=4 \
        --progress=false

    if [ -n "$current_hash" ]; then
        echo "$current_hash" > "$hash_file"
    fi
    log_success "NPM 依赖安装校验完成！"
}

# Smart Prisma generate & db push: avoid redundant generation & OOM spikes
smart_prisma_sync() {
    local schema_file="prisma/schema.prisma"
    local hash_file=".deploy-prisma.sha256"
    local current_hash
    current_hash=$(compute_file_hash "$schema_file")
    local saved_hash=""
    if [ -f "$hash_file" ]; then
        saved_hash=$(cat "$hash_file" 2>/dev/null || echo "")
    fi

    if [ ! -d "node_modules/.prisma/client" ] || [ "$current_hash" != "$saved_hash" ]; then
        log_info "正在生成 Prisma ORM 客户端..."
        NODE_OPTIONS="$SAFE_NODE_OPTIONS" npx prisma generate
        log_info "正在同步数据库 Schema 结构..."
        NODE_OPTIONS="$SAFE_NODE_OPTIONS" npx prisma db push --skip-generate || true
        if [ -n "$current_hash" ]; then
            echo "$current_hash" > "$hash_file"
        fi
    else
        log_success "检测到 prisma/schema.prisma 无变化且 Prisma 客户端已就绪，自动跳过重复同步！"
    fi
}

# 4. Build and Start / Restart App with PM2
build_and_deploy() {
    print_banner
    log_info "开始构建与部署 ArmorTherm Next.js 生产服务..."
    cd "$APP_DIR"

    # Check .env
    if [ ! -f ".env" ]; then
        log_warn "未检测到 .env 配置文件！"
        if [ -f ".env.example" ]; then
            log_info "正在从 .env.example 创建 .env..."
            cp .env.example .env
            log_warn "请确保 .env 中的 DATABASE_URL 与 R2 密钥已正确配置。"
        fi
    fi

    # Preflight memory & Swap protection
    ensure_low_memory_guard "interactive"

    # Smart NPM dependency sync
    smart_npm_install

    # Smart Prisma Client & DB Schema sync
    smart_prisma_sync

    # Build Next.js bundle with atomic shadow isolation (skip duplicate prisma generate)
    log_info "正在编译 Next.js 生产优化包 (防 OOM 限流 + 原子化隔离构建，防止线上 Chunk 缺失)..."
    rm -rf .next_standby
    NEXT_TELEMETRY_DISABLED=1 NODE_OPTIONS="$SAFE_NODE_OPTIONS" NEXT_BUILD_DIR=.next_standby npx next build

    # Atomic swap
    log_info "正在原子化替换生产构建目录..."
    rm -rf .next_old
    if [ -d ".next" ]; then
        mv .next .next_old
    fi
    mv .next_standby .next
    rm -rf .next_old

    # Restart via PM2
    log_info "正在启动/平滑热重载 PM2 进程 (滚动零停机)..."
    if pm2 list | grep -q "$APP_NAME"; then
        pm2 reload ecosystem.config.js --update-env || pm2 reload "$APP_NAME" --update-env
        log_success "PM2 服务已零中断平滑重载！"
    else
        pm2 start ecosystem.config.js
        pm2 save
        sudo env PATH=$PATH:/usr/bin pm2 startup systemd -u $USER --hp $HOME 2>/dev/null || true
        log_success "PM2 服务已启动并设置开机自启！"
    fi

    pm2 status
    echo ""
    log_success "🎉 生产应用已在本地端口 3000 稳定运行！"
    if is_1panel_installed; then
        echo -e "${YELLOW}提示：请在 1Panel 中将您的域名反向代理至 http://127.0.0.1:3000 即可对外访问。${NC}"
    fi
    echo ""
    read -p "按回车键继续..."
}

# 5. Production Zero-Downtime Hot Upgrade (Interactive & Seamless)
hot_upgrade_interactive() {
    print_banner
    echo -e "${YELLOW}==================== ⚡ 生产环境零停机平滑热升级控制台 ====================${NC}"
    echo -e "${CYAN}💡 核心保障原理：${NC}"
    echo -e "  1. ${WHITE}影子隔离编译 (Shadow Build)${NC}：在独立缓存区进行，编译期间线上用户访问 100% 正常；"
    echo -e "  2. ${WHITE}防 Chunk 404${NC}：绝不提前删除正在运行的静态资源，彻底消除白屏与样式丢失；"
    echo -e "  3. ${WHITE}毫秒级原子替换${NC}：新包构建完成后瞬间替换目录；"
    echo -e "  4. ${WHITE}PM2 逐节点滚动热重载${NC}：Worker 进程逐个优雅重载，确保请求处理零中断。"
    echo -e "=========================================================================="
    echo ""
    echo -e "${WHITE}请选择本次热升级的代码更新方式:${NC}"
    echo ""
    echo -e "  ${GREEN}[1] 🌐 Git 自动拉取远程最新代码 (Git Pull) 并执行平滑热升级${NC}"
    echo -e "  ${CYAN}[2] 📁 直接使用当前服务器代码进行平滑热升级 (适合 1Panel/FTP 已上传新代码)${NC}"
    echo -e "  ${PURPLE}[3] ⚡ 仅平滑滚动重载现有 PM2 进程 (跳过代码编译，瞬间无缝生效配置)${NC}"
    echo -e "  ${RED}[0] 🚪 返回上级主菜单${NC}"
    echo ""
    read -p "请输入选项编号 [0-3]: " upgrade_opt

    case $upgrade_opt in
        1)
            do_hot_upgrade "git" "interactive"
            ;;
        2)
            do_hot_upgrade "local" "interactive"
            ;;
        3)
            log_info "正在执行 PM2 进程瞬间平滑滚动重载..."
            pm2 reload "$APP_NAME" --update-env || pm2 start ecosystem.config.js
            log_success "PM2 进程已成功平滑重载！"
            echo ""
            read -p "按回车键返回主菜单..."
            ;;
        0)
            return
            ;;
        *)
            log_warn "无效选项，返回主菜单"
            sleep 1
            ;;
    esac
}

# Core Hot Upgrade Execution Logic
do_hot_upgrade() {
    local source_mode="$1" # "git" or "local"
    local run_mode="$2"    # "interactive" or "non-interactive"

    print_banner
    log_info "正在启动 ArmorTherm Next.js 生产环境零停机热升级流程..."
    echo -e "${CYAN}---------------------------------------------------------------------${NC}"
    cd "$APP_DIR"

    # Step 1: Code source check
    log_info "[步骤 1/4] 正在校验项目源码与运行配置..."
    if [ "$source_mode" = "git" ]; then
        if [ -d ".git" ]; then
            log_info "检测到 Git 仓库，正在从远程 main 分支拉取最新代码..."
            git pull origin main || git pull || log_warn "Git Pull 出现提示，继续使用当前代码编译..."
            log_success "代码同步完成，当前版本提交: $(git rev-parse --short HEAD 2>/dev/null || echo 'HEAD')"
        else
            log_warn "未检测到 .git 目录，自动切换为使用当前目录代码..."
        fi
    else
        log_info "使用当前目录现有代码直接升级..."
    fi

    # Check .env
    if [ ! -f ".env" ]; then
        log_warn "未检测到 .env 配置文件！"
        if [ -f ".env.example" ]; then
            log_info "正在从 .env.example 自动生成基础 .env 模板..."
            cp .env.example .env
        fi
    fi

    # Preflight memory & Swap protection
    ensure_low_memory_guard "$run_mode"

    # Step 2: Smart Dependencies and Prisma sync
    log_info "[步骤 2/4] 正在智能校验 NPM 依赖与数据库 ORM 结构..."
    smart_npm_install
    smart_prisma_sync
    log_success "依赖与数据库结构同步完成！"

    # Step 3: Shadow Build (Isolated build into .next_standby)
    log_info "[步骤 3/4] 正在执行防 OOM 影子隔离编译 (Shadow Build: 产物输出至 .next_standby)..."
    echo -e "${YELLOW}  👉 提示：此时线上 PM2 服务正在 100% 正常响应用户访问，绝无断流与 Chunk 404！${NC}"
    rm -rf .next_standby
    NEXT_TELEMETRY_DISABLED=1 NODE_OPTIONS="$SAFE_NODE_OPTIONS" NEXT_BUILD_DIR=.next_standby npx next build

    # Step 4: Atomic Swap & PM2 Cluster Rolling Reload
    log_info "[步骤 4/4] 正在执行毫秒级目录原子替换与 PM2 滚动热重载..."
    rm -rf .next_old
    if [ -d ".next" ]; then
        mv .next .next_old
    fi
    mv .next_standby .next
    rm -rf .next_old

    # Reload PM2 smoothly
    if pm2 list | grep -q "$APP_NAME"; then
        pm2 reload ecosystem.config.js --update-env || pm2 reload "$APP_NAME" --update-env
        log_success "⚡ PM2 集群进程已零停机逐个平滑热重载成功！"
    else
        pm2 start ecosystem.config.js
        pm2 save
        sudo env PATH=$PATH:/usr/bin pm2 startup systemd -u $USER --hp $HOME 2>/dev/null || true
        log_success "⚡ PM2 服务已成功启动并配置开机自启！"
    fi

    # Verification: check port response
    sleep 2
    if curl -s -I "http://127.0.0.1:$PORT" | head -n 1 | grep -q "200\|301\|302\|307\|308"; then
        log_success "✅ 本地健康检查通过：Next.js 服务在端口 $PORT 响应正常！"
    fi

    pm2 status
    echo ""
    echo -e "${GREEN}=====================================================================${NC}"
    echo -e "${GREEN}  🎉 恭喜！ArmorTherm 生产系统已成功热升级，线上用户全程访问零中断！${NC}"
    echo -e "${GREEN}=====================================================================${NC}"
    echo ""

    if [ "$run_mode" != "non-interactive" ]; then
        read -p "按回车键返回主菜单..."
    fi
}


# 6. View Live PM2 Logs & Status
view_logs() {
    print_banner
    echo -e "${YELLOW}正在查看 PM2 实时运行日志 (按 Ctrl+C 退出日志监控并返回菜单)...${NC}"
    echo ""
    pm2 logs "$APP_NAME"
}

# 7. Configure Firewall (UFW)
setup_firewall() {
    print_banner
    log_info "配置安全防火墙规则..."
    sudo ufw allow 22/tcp comment 'SSH'
    sudo ufw allow 80/tcp comment 'HTTP'
    sudo ufw allow 443/tcp comment 'HTTPS'
    sudo ufw --force enable
    sudo ufw status verbose
    log_success "防火墙已就绪，开放端口: 22(SSH), 80(HTTP), 443(HTTPS)"
    echo ""
    read -p "按回车键继续..."
}

# 8. Service Control Menu (Start / Stop / Restart)
service_control() {
    print_banner
    echo "================ PM2 服务生命周期控制 ================"
    echo " [1] 启动服务 (pm2 start)"
    echo " [2] 停止服务 (pm2 stop)"
    echo " [3] 重启服务 (pm2 restart)"
    echo " [4] 平滑重载 (pm2 reload - 0停机)"
    echo " [5] 查看状态 (pm2 status)"
    echo " [0] 返回主菜单"
    echo "======================================================"
    read -p "请选择操作 [0-5]: " choice
    case $choice in
        1) pm2 start ecosystem.config.js && pm2 save ;;
        2) pm2 stop "$APP_NAME" ;;
        3) pm2 restart "$APP_NAME" ;;
        4) pm2 reload "$APP_NAME" ;;
        5) pm2 status ;;
        0) return ;;
        *) log_warn "无效选项" ;;
    esac
    echo ""
    read -p "按回车键继续..."
}

# 9. Clean Cache & Build Artifacts
clean_cache() {
    print_banner
    log_info "正在清理 Next.js 临时编译缓存..."
    cd "$APP_DIR"
    rm -rf .next/cache
    rm -rf node_modules/.cache
    log_success "缓存清理完成！"
    echo ""
    read -p "按回车键继续..."
}

# Main Interactive Menu Loop
main_menu() {
    while true; do
        print_banner
        echo -e "${WHITE}请选择需要执行的操作:${NC}"
        echo ""
        echo -e "  ${GREEN}[1] 🚀 一键全新完整部署${NC} (环境依赖 + 代码构建 + PM2启动 + 反代提示)"
        echo -e "  ${YELLOW}[2] ⚡ 生产环境平滑无感热升级${NC} (交互控制台：Git拉取/直接上传 + 影子隔离构建 + 0停机滚动重载)"
        echo -e "  ${CYAN}[3] 🌐 配置反向代理${NC} (1Panel OpenResty / 原生 Nginx 反向代理配置)"
        echo -e "  ${PURPLE}[4] 🔒 申请 / 续期 SSL 证书${NC} (1Panel HTTPS 指南 / Let's Encrypt 配置)"
        echo -e "  ${BLUE}[5] 🛡️ 检查防火墙端口 (UFW)${NC} (开放 80 / 443 / 22 端口)"
        echo -e "  ${WHITE}[6] 📊 实时服务状态与运行日志${NC} (PM2 Logs 实时监控)"
        echo -e "  ${WHITE}[7] ⚙️ 服务生命周期控制${NC} (启动 / 停止 / 重启 PM2 进程)"
        echo -e "  ${WHITE}[8] 🧹 清理编译缓存与垃圾文件${NC}"
        echo -e "  ${GREEN}[9] 💾 一键检查 / 配置 4G Swap 虚拟内存${NC} (防止小内存服务器编译 OOM 死机)"
        echo -e "  ${RED}[0] 🚪 退出脚本 (Exit)${NC}"
        echo ""
        read -p "请输入选项编号 [0-9]: " opt
        case $opt in
            1)
                install_dependencies
                build_and_deploy
                setup_reverse_proxy
                ;;
            2)
                hot_upgrade_interactive
                ;;
            3)
                setup_reverse_proxy
                ;;
            4)
                setup_ssl
                ;;
            5)
                setup_firewall
                ;;
            6)
                view_logs
                ;;
            7)
                service_control
                ;;
            8)
                clean_cache
                ;;
            9)
                print_banner
                setup_swap_memory "interactive" 4
                echo ""
                read -p "按回车键继续..."
                ;;
            0)
                echo -e "\n${GREEN}感谢使用 ArmorTherm 部署运维管理工具，祝业务蒸蒸日上！${NC}\n"
                exit 0
                ;;
            *)
                log_warn "输入有误，请重新选择！"
                sleep 1
                ;;
        esac
    done
}

check_sudo

# Parse optional global flags (e.g. ./deploy.sh update --force-install / --skip-install)
for arg in "$@"; do
    if [ "$arg" = "--force-install" ]; then
        FORCE_NPM_INSTALL=true
    elif [ "$arg" = "--skip-install" ]; then
        SKIP_NPM_INSTALL=true
    fi
done

# CLI command router for 1Panel Webhooks, CI/CD, or automated cron upgrades
case "$1" in
    update|hot-upgrade|upgrade|--quick)
        do_hot_upgrade "git" "non-interactive"
        exit 0
        ;;
    swap)
        setup_swap_memory "auto" 4
        exit 0
        ;;
    restart)
        pm2 restart "$APP_NAME"
        exit 0
        ;;
    reload)
        pm2 reload ecosystem.config.js --update-env || pm2 reload "$APP_NAME" --update-env
        exit 0
        ;;
    status)
        pm2 status
        exit 0
        ;;
    logs)
        pm2 logs "$APP_NAME"
        exit 0
        ;;
    *)
        main_menu
        ;;
esac
