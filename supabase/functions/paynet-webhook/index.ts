// Paynet UWS JSON-RPC 2.0 Merchant Service
// Methods: GetInformation, PerformTransaction, CheckTransaction, CancelTransaction, GetStatement
// Auth: HTTP Basic Authentication (username: medall_paynet, serviceId: 10424)
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { notifyPaymentPaid } from "../_shared/payment-notify.ts";
import {
  formatPaynetTimestamp,
  normalizeUzPhoneDigits,
  parsePaynetDateGmt5,
  parsePositiveInt,
  PAYNET_DEFAULT_SERVICE_ID,
  PAYNET_DEFAULT_USERNAME,
  PAYNET_ERROR,
  PAYNET_MAX_AMOUNT_TIYIN,
  rpcError,
  rpcResult,
  verifyPaynetBasicAuth,
  type JsonRpcId,
} from "../_shared/paynet-uws.ts";

const MAX_BODY_BYTES = 64 * 1024;

function json(body: unknown, status = 200, extraHeaders: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...extraHeaders,
    },
  });
}

function configuredServiceId(): number {
  const raw = Deno.env.get("PAYNET_SERVICE_ID");
  const parsed = raw ? parsePositiveInt(raw) : null;
  return parsed ?? PAYNET_DEFAULT_SERVICE_ID;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return json(
      rpcError(null, PAYNET_ERROR.INVALID_HTTP_METHOD, "Only POST requests are supported"),
      200,
    );
  }

  const expectedUsername = (Deno.env.get("PAYNET_BASIC_AUTH_USERNAME") ?? PAYNET_DEFAULT_USERNAME).trim();
  const expectedPassword = Deno.env.get("PAYNET_BASIC_AUTH_PASSWORD") ?? "";
  if (!expectedUsername || !expectedPassword) {
    console.error("paynet-webhook: PAYNET_BASIC_AUTH_PASSWORD is not configured");
    return json(
      rpcError(null, PAYNET_ERROR.INTERNAL_ERROR, "Paynet Basic Auth credentials are not configured"),
      500,
    );
  }

  if (!verifyPaynetBasicAuth(req.headers.get("Authorization"), expectedUsername, expectedPassword)) {
    return json(
      rpcError(null, PAYNET_ERROR.INVALID_CREDENTIALS, "Неверный логин или пароль"),
      401,
      { "WWW-Authenticate": 'Basic realm="Paynet UWS"' },
    );
  }

  const rawBody = await req.text();
  if (new TextEncoder().encode(rawBody).length > MAX_BODY_BYTES) {
    return json(rpcError(null, PAYNET_ERROR.INVALID_REQUEST, "Payload too large"));
  }

  let payload: unknown;
  try {
    payload = JSON.parse(rawBody || "null");
  } catch {
    return json(rpcError(null, PAYNET_ERROR.PARSE_ERROR, "Ошибка парсинга JSON"));
  }

  if (!isRecord(payload)) {
    return json(rpcError(null, PAYNET_ERROR.INVALID_REQUEST, "Некорректный RPC-запрос"));
  }

  const id: JsonRpcId =
    typeof payload.id === "string" || typeof payload.id === "number" ? payload.id : null;

  if (payload.jsonrpc !== "2.0" || typeof payload.method !== "string" || !isRecord(payload.params)) {
    return json(rpcError(id, PAYNET_ERROR.INVALID_REQUEST, "В RPC-запросе отсутствуют обязательные поля"));
  }

  const method = payload.method.trim();
  const params = payload.params;
  const expectedServiceId = configuredServiceId();

  const serviceId = parsePositiveInt(params.serviceId);
  if (serviceId === null) {
    return json(rpcError(id, PAYNET_ERROR.MISSING_PARAMS, "Не задан обязательный параметр serviceId"));
  }
  if (serviceId !== expectedServiceId) {
    return json(rpcError(id, PAYNET_ERROR.SERVICE_NOT_FOUND, "Услуга не найдена"));
  }

  const admin = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  try {
    if (method === "GetInformation") {
      const fields = isRecord(params.fields) ? params.fields : null;
      if (!fields || fields.phone === undefined || fields.phone === null || String(fields.phone).trim() === "") {
        return json(rpcError(id, PAYNET_ERROR.MISSING_PARAMS, "Не задан обязательный параметр phone"));
      }
      const phoneDigits = normalizeUzPhoneDigits(fields.phone);
      if (!phoneDigits) {
        return json(rpcError(id, PAYNET_ERROR.INVALID_PARAM_1, "Ошибка валидации параметра phone"));
      }

      const { data: account, error } = await admin.rpc("paynet_lookup_account", {
        _phone_digits: phoneDigits,
      });
      if (error) throw error;
      if (!account?.found) {
        return json(rpcError(id, PAYNET_ERROR.CLIENT_NOT_FOUND, "Клиент не найден"));
      }

      return json(
        rpcResult(id, {
          status: "0",
          timestamp: formatPaynetTimestamp(),
          fields: {
            name: String(account.full_name ?? ""),
            phone: phoneDigits,
            balance: Math.round(Number(account.balance ?? 0)),
          },
        }),
      );
    }

    if (method === "PerformTransaction") {
      const transactionId = parsePositiveInt(params.transactionId);
      const amountTiyin = parsePositiveInt(params.amount);
      const fields = isRecord(params.fields) ? params.fields : null;

      if (transactionId === null || !fields || fields.phone === undefined || fields.phone === null) {
        return json(rpcError(id, PAYNET_ERROR.MISSING_PARAMS, "Не заданы один или несколько обязательных параметров"));
      }
      if (amountTiyin === null || amountTiyin < 100) {
        return json(rpcError(id, PAYNET_ERROR.INVALID_AMOUNT, "Неверная сумма"));
      }
      if (amountTiyin > PAYNET_MAX_AMOUNT_TIYIN) {
        return json(rpcError(id, PAYNET_ERROR.AMOUNT_EXCEEDS_LIMIT, "Сумма превышает максимальный лимит"));
      }

      const phoneDigits = normalizeUzPhoneDigits(fields.phone);
      if (!phoneDigits) {
        return json(rpcError(id, PAYNET_ERROR.INVALID_PARAM_1, "Ошибка валидации параметра phone"));
      }

      const { data: result, error } = await admin.rpc("paynet_perform_transaction", {
        _transaction_id: transactionId,
        _service_id: serviceId,
        _phone_digits: phoneDigits,
        _amount_tiyin: amountTiyin,
        _metadata: { source: "paynet_uws", raw_fields: fields },
      });
      if (error) throw error;
      if (!result?.ok) {
        return json(
          rpcError(
            id,
            Number(result?.error_code ?? PAYNET_ERROR.INTERNAL_ERROR),
            String(result?.message ?? "Системная ошибка"),
          ),
        );
      }

      await notifyPaymentPaid(admin, {
        provider: "paynet",
        amount: Number(result.amount_uzs),
        purpose: "Avans kartani to'ldirish (Paynet)",
        paymentId: String(result.payment_id),
        userId: String(result.user_id),
        transactionId: String(transactionId),
      });

      return json(
        rpcResult(id, {
          providerTrnId: Number(result.provider_trn_id),
          timestamp: formatPaynetTimestamp(String(result.performed_at)),
          fields: {
            phone: phoneDigits,
          },
        }),
      );
    }

    if (method === "CheckTransaction") {
      const transactionId = parsePositiveInt(params.transactionId);
      if (transactionId === null) {
        return json(rpcError(id, PAYNET_ERROR.MISSING_PARAMS, "Не задан обязательный параметр transactionId"));
      }

      const { data: tx, error } = await admin
        .from("paynet_transactions")
        .select("provider_trn_id,state,performed_at,cancelled_at")
        .eq("transaction_id", transactionId)
        .eq("service_id", serviceId)
        .maybeSingle();
      if (error) throw error;
      if (!tx) {
        return json(rpcError(id, PAYNET_ERROR.TX_NOT_FOUND, "Транзакция не найдена"));
      }

      const ts = tx.state === 2 && tx.cancelled_at ? tx.cancelled_at : tx.performed_at;
      return json(
        rpcResult(id, {
          providerTrnId: Number(tx.provider_trn_id),
          timestamp: formatPaynetTimestamp(String(ts)),
          transactionState: Number(tx.state),
        }),
      );
    }

    if (method === "CancelTransaction") {
      const transactionId = parsePositiveInt(params.transactionId);
      if (transactionId === null) {
        return json(rpcError(id, PAYNET_ERROR.MISSING_PARAMS, "Не задан обязательный параметр transactionId"));
      }

      const { data: result, error } = await admin.rpc("paynet_cancel_transaction", {
        _transaction_id: transactionId,
        _service_id: serviceId,
      });
      if (error) throw error;
      if (!result?.ok) {
        return json(
          rpcError(
            id,
            Number(result?.error_code ?? PAYNET_ERROR.INTERNAL_ERROR),
            String(result?.message ?? "Системная ошибка"),
          ),
        );
      }

      return json(
        rpcResult(id, {
          providerTrnId: Number(result.provider_trn_id),
          timestamp: formatPaynetTimestamp(String(result.cancelled_at)),
          transactionState: Number(result.transaction_state ?? 2),
        }),
      );
    }

    if (method === "GetStatement") {
      const dateFrom = parsePaynetDateGmt5(params.dateFrom);
      const dateTo = parsePaynetDateGmt5(params.dateTo);
      if (!dateFrom || !dateTo || dateFrom.getTime() > dateTo.getTime()) {
        return json(rpcError(id, PAYNET_ERROR.INVALID_DATE_FORMAT, "Неверный формат даты и времени"));
      }

      const { data: rows, error } = await admin
        .from("paynet_transactions")
        .select("provider_trn_id,transaction_id,amount_tiyin,performed_at")
        .eq("service_id", serviceId)
        .eq("state", 1)
        .gte("performed_at", dateFrom.toISOString())
        .lte("performed_at", dateTo.toISOString())
        .order("performed_at", { ascending: true });
      if (error) throw error;

      const statements = (rows ?? []).map((row) => ({
        amount: Number(row.amount_tiyin),
        providerTrnId: Number(row.provider_trn_id),
        transactionId: Number(row.transaction_id),
        timestamp: formatPaynetTimestamp(String(row.performed_at)),
      }));

      return json(rpcResult(id, { statements }));
    }

    return json(rpcError(id, PAYNET_ERROR.METHOD_NOT_FOUND, "Запрашиваемый метод не найден"));
  } catch (err) {
    console.error("paynet-webhook error:", err instanceof Error ? err.message : String(err));
    return json(rpcError(id, PAYNET_ERROR.INTERNAL_ERROR, "Системная (внутренняя ошибка)"));
  }
});