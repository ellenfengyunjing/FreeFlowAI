const params = new URLSearchParams(window.location.search);
const orderId = params.get('order') || '';
const accessToken = params.get('token') || '';
const rawApiBaseUrl = window.FREEFLOW_PAYMENT_CONFIG?.apiBaseUrl?.replace(/\/$/, '');
const buildApiUrl = (path) => {
  const base = new URL(rawApiBaseUrl);
  const sharecode = base.searchParams.get('sharecode');
  const url = new URL(path, base);
  if (sharecode) url.searchParams.set('sharecode', sharecode);
  return url.toString();
};
const icon = document.getElementById('status-icon');
const title = document.getElementById('status-title');
const description = document.getElementById('status-description');
const knowledgeCard = document.getElementById('knowledge-card');
const retryButton = document.getElementById('retry-status');
const orderReference = document.getElementById('order-reference');
let attempts = 0;
let pollTimer;
let toastTimer;

function showState(state, heading, detail) {
  icon.className = `status-icon ${state}`;
  icon.replaceChildren();
  if (state === 'pending') icon.appendChild(document.createElement('span'));
  title.textContent = heading;
  description.textContent = detail;
  knowledgeCard.hidden = true;
  retryButton.hidden = state === 'pending';
}

function showPaid(result) {
  window.clearTimeout(pollTimer);
  showState('success', '支付已确认，会员权益已解锁', '欢迎加入 FreeFlow AI 实战年度会员。');
  document.getElementById('membership-expiry').textContent = new Date(result.expiresAt).toLocaleDateString('zh-CN');
  const link = document.getElementById('knowledge-link');
  link.href = result.knowledgeBase.url;
  document.getElementById('open-knowledge').href = result.knowledgeBase.url;
  document.getElementById('knowledge-password').textContent = result.knowledgeBase.password;
  knowledgeCard.hidden = false;
  retryButton.hidden = true;
  document.title = '支付成功，会员已解锁｜FreeFlow AI';
}

function schedulePoll() {
  attempts += 1;
  if (attempts >= 40) {
    showState('warning', '暂未确认到账', '如果你已经完成付款，请稍后重新查询。若长时间未解锁，请联系我们并提供订单号。');
    return;
  }
  pollTimer = window.setTimeout(checkOrder, 3000);
}

async function checkOrder() {
  window.clearTimeout(pollTimer);
  retryButton.hidden = true;
  if (!orderId || !accessToken || !rawApiBaseUrl) {
    showState('error', '订单访问信息不完整', '请使用支付后自动返回的完整链接，或返回会员页面重新发起支付。');
    return;
  }
  orderReference.hidden = false;
  document.getElementById('order-number').textContent = orderId;
  try {
    const response = await fetch(`${buildApiUrl(`/api/orders/${encodeURIComponent(orderId)}`)}&token=${encodeURIComponent(accessToken)}`, {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    });
    if (response.status === 404) {
      showState('error', '订单不存在或访问凭证无效', '请确认你使用的是支付后返回的完整链接。知识库不会因手动输入订单号而解锁。');
      return;
    }
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || '订单状态暂时无法读取。');
    if (result.state === 'paid') return showPaid(result);
    if (['pending', 'checkout_created'].includes(result.state)) {
      showState('pending', '支付已提交，正在确认到账', 'Waffo 正在处理支付通知。确认完成后，本页会自动显示知识库链接和密码。');
      return schedulePoll();
    }
    if (result.state === 'expired') {
      showState('warning', '会员有效期已结束', '本次会员权益已到期，请返回会员页面重新购买。');
      return;
    }
    if (['refunded', 'chargeback'].includes(result.state)) {
      showState('warning', '该订单的会员权益已关闭', '订单已退款或进入拒付处理。如有疑问，请联系我们并提供订单号。');
      return;
    }
    showState('warning', '尚未确认付款', '这笔订单尚未完成支付。你可以重新查询，或返回会员页面重新发起支付。');
  } catch (error) {
    attempts += 1;
    if (attempts < 8) {
      showState('pending', '正在重新连接支付服务', '网络暂时不稳定，页面会自动重试。');
      pollTimer = window.setTimeout(checkOrder, 3000);
    } else {
      showState('warning', '暂时无法读取订单状态', error.message || '请稍后重新查询。');
    }
  }
}

retryButton.addEventListener('click', () => {
  attempts = 0;
  checkOrder();
});

document.getElementById('copy-knowledge').addEventListener('click', async () => {
  const url = document.getElementById('open-knowledge').href;
  const password = document.getElementById('knowledge-password').textContent;
  const text = `FreeFlow AI 实战知识库\n链接：${url}\n访问密码：${password}`;
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
    } else {
      const input = document.createElement('textarea');
      input.value = text;
      input.style.position = 'fixed';
      input.style.opacity = '0';
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      input.remove();
    }
    const toast = document.getElementById('toast');
    toast.textContent = '已复制知识库链接与访问密码';
    toast.classList.add('show');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove('show'), 2400);
  } catch {
    document.getElementById('toast').textContent = '复制失败，请手动复制';
    document.getElementById('toast').classList.add('show');
  }
});

checkOrder();
