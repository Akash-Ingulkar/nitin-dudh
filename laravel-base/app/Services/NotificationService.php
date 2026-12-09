<?php

namespace App\Services;

use App\Models\Bill;
use App\Models\Delivery;
use App\Models\SystemSetting;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Config;

class NotificationService
{
    /* ─────────────────────────────────────────────────────────────────
       DELIVERY NOTIFICATIONS
    ───────────────────────────────────────────────────────────────── */

    public function notifyDeliveryComplete(Delivery $delivery): void
    {
        if (SystemSetting::get('notify_delivery_complete', '1') !== '1') return;

        $customer = $delivery->customer->load('user');
        $name     = $customer->user->name;
        $liters   = $delivery->delivered_liters;
        $time     = $delivery->delivered_at?->format('d M, h:i A');

        $message = "Dear {$name}, your milk delivery of {$liters} L is completed on {$time}. Thank you! — Nitin Dugdhalay";
        $subject = 'Milk Delivery Completed';

        $this->dispatch($customer->user, $subject, $message, 'delivery');

        try { $this->waDeliveryCompleted($delivery); }
        catch (\Exception $e) { Log::error("WhatsApp delivery notification failed: " . $e->getMessage()); }
    }

    /* ─────────────────────────────────────────────────────────────────
       BILL NOTIFICATIONS
    ───────────────────────────────────────────────────────────────── */

    public function sendBillGenerated(Bill $bill): void
    {
        if (SystemSetting::get('notify_bill_generated', '1') !== '1') return;

        $customer = $bill->customer->load('user');
        $name     = $customer->user->name;
        $month    = $bill->billing_month;
        $amount   = $bill->grand_total;
        $due      = $bill->due_date?->format('d M Y');

        $message = "Dear {$name}, your milk bill for {$month} is ₹{$amount}. Due date: {$due}. Log in to pay. — Nitin Dugdhalay";
        $subject = "Your Milk Bill — {$month}";

        $this->dispatch($customer->user, $subject, $message, 'bill');

        try { $this->waBillGenerated($bill); }
        catch (\Exception $e) { Log::error("WhatsApp bill notification failed: " . $e->getMessage()); }
    }

    /* ─────────────────────────────────────────────────────────────────
       PAYMENT RECEIVED
    ───────────────────────────────────────────────────────────────── */

    public function notifyPaymentReceived(Bill $bill, float $amount): void
    {
        $customer = $bill->customer->load('user');
        $name     = $customer->user->name;
        $balance  = $bill->outstanding_balance;

        $message = "Dear {$name}, payment of ₹{$amount} received for {$bill->billing_month}."
            . ($balance > 0 ? " Remaining balance: ₹{$balance}." : " Bill fully paid! Thank you.")
            . " — Nitin Dugdhalay";
        $subject = "Payment Received — ₹{$amount}";

        $this->dispatch($customer->user, $subject, $message, 'payment');

        try { $this->waPaymentReceived($bill, $amount); }
        catch (\Exception $e) { Log::error("WhatsApp payment notification failed: " . $e->getMessage()); }
    }

    /* ─────────────────────────────────────────────────────────────────
       PAYMENT REMINDER
    ───────────────────────────────────────────────────────────────── */

    public function sendPaymentReminder(Bill $bill): void
    {
        if (SystemSetting::get('notify_payment_reminder', '1') !== '1') return;

        $customer = $bill->customer->load('user');
        $name     = $customer->user->name;
        $due      = $bill->outstanding_balance;
        $dueDate  = $bill->due_date?->format('d M Y');

        $message = "Dear {$name}, reminder: ₹{$due} is pending for {$bill->billing_month}. Please pay by {$dueDate}. — Nitin Dugdhalay";
        $subject = "Payment Reminder — ₹{$due} due";

        $this->dispatch($customer->user, $subject, $message, 'reminder');

        try { $this->waPaymentReminder($bill); }
        catch (\Exception $e) { Log::error("WhatsApp reminder notification failed: " . $e->getMessage()); }
    }

    /* ─────────────────────────────────────────────────────────────────
       TEST METHODS (called from SettingsController)
    ───────────────────────────────────────────────────────────────── */

    public function sendTestEmail(string $to, string $body): void
    {
        $this->sendEmail($to, 'Nitin Dugdhalay Test Notification', $body);
    }

    public function sendTestSms(string $to, string $body): void
    {
        $this->sendSms($to, $body);
    }

    public function sendTestWhatsApp(string $to, string $body): void
    {
        $tpl = SystemSetting::get('whatsapp_tpl_test', 'hello_world1');
        $this->sendWhatsAppTemplate($to, $tpl, []);
    }

    /* ─────────────────────────────────────────────────────────────────
       INTERNAL DISPATCHER — sends to every enabled channel
    ───────────────────────────────────────────────────────────────── */

    private function dispatch(object $user, string $subject, string $message, string $type): void
    {
        // Always log in notifications_log
        $this->log($user->id, $subject, $message, $type);

        // Email
        if (SystemSetting::get('email_enabled', '0') === '1') {
            try { $this->sendEmail($user->email, $subject, $message); }
            catch (\Exception $e) { Log::error("Email failed: " . $e->getMessage()); }
        }

        // SMS
        if (SystemSetting::get('sms_enabled', '0') === '1') {
            try { $this->sendSms($user->phone, $message); }
            catch (\Exception $e) { Log::error("SMS failed: " . $e->getMessage()); }
        }

        // WhatsApp is handled per-event via typed template methods (waDeliveryCompleted, etc.)
    }

    /* ─────────────────────────────────────────────────────────────────
       CHANNEL IMPLEMENTATIONS
    ───────────────────────────────────────────────────────────────── */

    /**
     * Point Laravel's mailer at the SMTP account saved in Admin → Settings.
     * Returns false when no SMTP account is saved (the default mailer from .env is then used — "log" locally).
     */
    public function configureSmtpFromSettings(): bool
    {
        $host = SystemSetting::get('mail_host');
        $user = SystemSetting::get('mail_username');
        $pass = SystemSetting::get('mail_password');
        $from = SystemSetting::get('mail_from_address');
        if (!$host || !$user || !$pass || !$from) {
            return false;
        }

        Config::set('mail.default', 'smtp');
        Config::set('mail.mailers.smtp.host',       $host);
        Config::set('mail.mailers.smtp.port',       (int) SystemSetting::get('mail_port', '587'));
        Config::set('mail.mailers.smtp.username',   $user);
        Config::set('mail.mailers.smtp.password',   $pass);
        Config::set('mail.mailers.smtp.encryption', SystemSetting::get('mail_encryption', 'tls'));
        Config::set('mail.from.address',            $from);
        Config::set('mail.from.name',               SystemSetting::get('mail_from_name', 'Nitin Dugdhalay Milk'));
        app('mail.manager')->purge('smtp');

        return true;
    }

    private function sendEmail(string $to, string $subject, string $body): void
    {
        $host     = SystemSetting::get('mail_host');
        $port     = SystemSetting::get('mail_port', '587');
        $user     = SystemSetting::get('mail_username');
        $pass     = SystemSetting::get('mail_password');
        $from     = SystemSetting::get('mail_from_address');
        $fromName = SystemSetting::get('mail_from_name', 'Nitin Dugdhalay Milk');
        $enc      = SystemSetting::get('mail_encryption', 'tls');

        if (!$host || !$user || !$pass || !$from) {
            throw new \Exception('Email not configured. Please set SMTP settings.');
        }

        // Dynamically configure mail at runtime from DB settings
        Config::set('mail.default', 'smtp');
        Config::set('mail.mailers.smtp.host',       $host);
        Config::set('mail.mailers.smtp.port',       (int) $port);
        Config::set('mail.mailers.smtp.username',   $user);
        Config::set('mail.mailers.smtp.password',   $pass);
        Config::set('mail.mailers.smtp.encryption', $enc);
        Config::set('mail.from.address',            $from);
        Config::set('mail.from.name',               $fromName);

        // Purge cached transport so the new config is picked up
        app('mail.manager')->purge('smtp');

        Mail::raw($body, function ($msg) use ($to, $subject, $from, $fromName) {
            $msg->to($to)
                ->from($from, $fromName)
                ->subject($subject);
        });
    }

    private function sendSms(string $phone, string $message): void
    {
        $authKey    = SystemSetting::get('msg91_auth_key');
        $senderId   = SystemSetting::get('msg91_sender_id', 'SHVTRN');
        $templateId = SystemSetting::get('msg91_template_id');

        if (!$authKey) {
            throw new \Exception('SMS not configured. Please set MSG91 Auth Key.');
        }

        $smsDigits = preg_replace('/\D/', '', $phone);
        $mobile = (strlen($smsDigits) === 12 && str_starts_with($smsDigits, '91'))
            ? $smsDigits
            : '91' . $smsDigits;

        $payload = [
            'sender'     => $senderId,
            'route'      => '4',
            'country'    => '91',
            'sms'        => [['message' => $message, 'to' => [$mobile]]],
        ];

        if ($templateId) {
            $payload['template_id'] = $templateId;
        }

        $response = Http::withHeaders(['authkey' => $authKey, 'content-type' => 'application/json'])
            ->post('https://api.msg91.com/api/v5/flow/', $payload);

        if (!$response->successful()) {
            throw new \Exception('MSG91 SMS failed: ' . $response->body());
        }
    }

    /**
     * Send a WhatsApp template message via Meta Cloud API.
     * $templateName  — the approved Meta template name (e.g. "delivery_completed")
     * $components    — array of template parameter components
     */
    public function sendWhatsAppTemplate(string $phone, string $templateName, array $components = []): void
    {
        $provider      = SystemSetting::get('whatsapp_provider', 'meta');
        $accessToken   = SystemSetting::get('whatsapp_access_token');
        $phoneNumberId = SystemSetting::get('whatsapp_phone_number_id');
        $fromPhone     = SystemSetting::get('whatsapp_phone');
        $authKey       = SystemSetting::get('whatsapp_auth_key');

        $digits = preg_replace('/\D/', '', $phone);
        $mobile = (strlen($digits) === 12 && str_starts_with($digits, '91'))
            ? $digits
            : '91' . $digits;

        if ($provider === 'meta') {
            if (!$accessToken || !$phoneNumberId) {
                throw new \Exception('Meta WhatsApp not configured (access_token / phone_number_id missing).');
            }

            $langCode = SystemSetting::get('whatsapp_language', 'en');
            $payload = [
                'messaging_product' => 'whatsapp',
                'to'                => $mobile,
                'type'              => 'template',
                'template'          => [
                    'name'       => $templateName,
                    'language'   => ['code' => $langCode],
                    'components' => $components,
                ],
            ];

            $response = Http::withToken($accessToken)
                ->post("https://graph.facebook.com/v19.0/{$phoneNumberId}/messages", $payload);

            if (!$response->successful()) {
                throw new \Exception('Meta WhatsApp failed: ' . $response->body());
            }

        } elseif ($provider === 'msg91') {
            if (!$authKey) throw new \Exception('MSG91 auth key missing.');
            $response = Http::withHeaders(['authkey' => $authKey, 'content-type' => 'application/json'])
                ->post('https://api.msg91.com/api/v5/whatsapp/whatsapp-outbound-message/bulk/', [
                    'integrated_number' => $fromPhone,
                    'content_type'      => 'template',
                    'payload'           => [
                        'to'                => $mobile,
                        'type'              => 'text',
                        'messaging_product' => 'whatsapp',
                        'text'              => ['body' => $this->flattenComponents($components)],
                    ],
                ]);
            if (!$response->successful()) throw new \Exception('WhatsApp (MSG91) failed: ' . $response->body());

        } elseif ($provider === 'twilio') {
            $sid   = $authKey;
            $token = SystemSetting::get('whatsapp_auth_token');
            if (!$sid || !$token) throw new \Exception('Twilio credentials missing.');
            $response = Http::withBasicAuth($sid, $token)->asForm()
                ->post("https://api.twilio.com/2010-04-01/Accounts/{$sid}/Messages.json", [
                    'From' => "whatsapp:{$fromPhone}",
                    'To'   => "whatsapp:{$mobile}",
                    'Body' => $this->flattenComponents($components),
                ]);
            if (!$response->successful()) throw new \Exception('Twilio WhatsApp failed: ' . $response->body());

        } elseif ($provider === 'interakt') {
            if (!$authKey) {
                throw new \Exception('Interakt API Key not configured. Please add it in Settings → WhatsApp.');
            }

            // Interakt needs country code + 10-digit number separately
            $digits = preg_replace('/\D/', '', $phone);
            if (strlen($digits) === 12 && str_starts_with($digits, '91')) {
                $phoneNum = substr($digits, 2);
            } elseif (strlen($digits) === 10) {
                $phoneNum = $digits;
            } else {
                $phoneNum = substr($digits, -10);
            }

            // Extract ordered body text values from Meta-style components array
            $bodyValues = [];
            foreach ($components as $component) {
                if (($component['type'] ?? '') === 'body') {
                    foreach ($component['parameters'] ?? [] as $param) {
                        if (($param['type'] ?? '') === 'text') {
                            $bodyValues[] = $param['text'];
                        }
                    }
                }
            }

            $payload = [
                'countryCode'  => '91',
                'phoneNumber'  => $phoneNum,
                'callbackData' => 'nitin_notification',
                'type'         => 'Template',
                'template'     => [
                    'name'         => $templateName,
                    'languageCode' => 'en',
                    'bodyValues'   => $bodyValues,
                ],
            ];

            $response = Http::withHeaders([
                'Authorization' => 'Basic ' . $authKey,
                'Content-Type'  => 'application/json',
            ])->post('https://api.interakt.ai/v1/public/message/', $payload);

            if (!$response->successful()) {
                throw new \Exception('Interakt WhatsApp failed: ' . $response->body());
            }
        }
    }

    private function sendWhatsApp(string $phone, string $message): void
    {
        $tpl = SystemSetting::get('whatsapp_tpl_delivery', 'milk_delivery');
        $this->sendWhatsAppTemplate($phone, $tpl, [[
            'type'       => 'body',
            'parameters' => [
                ['type' => 'text', 'text' => 'Test Customer'],
                ['type' => 'text', 'text' => date('d M Y')],
                ['type' => 'text', 'text' => '2.00 L'],
                ['type' => 'text', 'text' => '1.00 L'],
                ['type' => 'text', 'text' => '1.00 L'],
            ],
        ]]);
    }

    /** Flatten template components into plain text (fallback for non-Meta providers) */
    private function flattenComponents(array $components): string
    {
        $texts = [];
        foreach ($components as $c) {
            foreach ($c['parameters'] ?? [] as $p) {
                if (($p['type'] ?? '') === 'text') $texts[] = $p['text'];
            }
        }
        return implode(' | ', $texts);
    }

    /* ─── Template builders — called directly from controllers ─── */

    public function waDeliveryCompleted(Delivery $delivery): void
    {
        if (SystemSetting::get('whatsapp_enabled', '0') !== '1') return;
        if (SystemSetting::get('notify_delivery_complete', '1') !== '1') return;

        $delivery->load('customer.user');
        $phone = $delivery->customer->user->phone ?? null;
        if (!$phone) return;

        $name    = $delivery->customer->user->name;
        $cow   = number_format((float)($delivery->delivered_cow_liters ?? 0), 2);
        $buf   = number_format((float)($delivery->delivered_buffalo_liters ?? 0), 2);
        $total = number_format((float)($delivery->delivered_liters ?? 0), 2);
        $date  = $delivery->delivered_at instanceof \Carbon\Carbon
            ? $delivery->delivered_at->setTimezone('Asia/Kolkata')->format('d M Y, h:i A')
            : ($delivery->delivery_date instanceof \Carbon\Carbon
                ? $delivery->delivery_date->format('d M Y')
                : (string) $delivery->delivery_date);

        $tpl  = SystemSetting::get('whatsapp_tpl_delivery', 'delivery_completed');

        $this->sendWhatsAppTemplate($phone, $tpl, [[
            'type' => 'body',
            'parameters' => [
                ['type' => 'text', 'text' => $name],
                ['type' => 'text', 'text' => $date],
                ['type' => 'text', 'text' => $total . ' L'],
                ['type' => 'text', 'text' => $cow . ' L'],
                ['type' => 'text', 'text' => $buf . ' L'],
            ],
        ]]);
    }

    public function waBillGenerated(Bill $bill): void
    {
        if (SystemSetting::get('whatsapp_enabled', '0') !== '1') return;
        if (SystemSetting::get('notify_bill_generated', '1') !== '1') return;

        $bill->load('customer.user');
        $phone = $bill->customer->user->phone ?? null;
        if (!$phone) return;

        $name   = $bill->customer->user->name;
        $month  = $bill->billing_month;
        $amount = number_format((float)$bill->grand_total, 2);
        $due    = $bill->due_date instanceof \Carbon\Carbon
            ? $bill->due_date->format('d M Y')
            : (string) $bill->due_date;

        $tpl = SystemSetting::get('whatsapp_tpl_bill', 'bill_generated');

        $this->sendWhatsAppTemplate($phone, $tpl, [[
            'type' => 'body',
            'parameters' => [
                ['type' => 'text', 'text' => $name],
                ['type' => 'text', 'text' => $month],
                ['type' => 'text', 'text' => '₹' . $amount],
                ['type' => 'text', 'text' => $due],
            ],
        ]]);
    }

    public function waPaymentReminder(Bill $bill): void
    {
        if (SystemSetting::get('whatsapp_enabled', '0') !== '1') return;

        $bill->load('customer.user');
        $phone = $bill->customer->user->phone ?? null;
        if (!$phone) return;

        $name    = $bill->customer->user->name;
        $balance = number_format((float)$bill->outstanding_balance, 2);
        $month   = $bill->billing_month;
        $due     = $bill->due_date instanceof \Carbon\Carbon
            ? $bill->due_date->format('d M Y')
            : (string) $bill->due_date;

        $tpl = SystemSetting::get('whatsapp_tpl_reminder', 'payment_reminder');

        $this->sendWhatsAppTemplate($phone, $tpl, [[
            'type' => 'body',
            'parameters' => [
                ['type' => 'text', 'text' => $name],
                ['type' => 'text', 'text' => '₹' . $balance],
                ['type' => 'text', 'text' => $month],
                ['type' => 'text', 'text' => $due],
            ],
        ]]);
    }

    public function waPaymentReceived(Bill $bill, float $amount): void
    {
        if (SystemSetting::get('whatsapp_enabled', '0') !== '1') return;

        $bill->load('customer.user');
        $phone = $bill->customer->user->phone ?? null;
        if (!$phone) return;

        $name    = $bill->customer->user->name;
        $balance = number_format((float)$bill->outstanding_balance, 2);
        $tpl     = SystemSetting::get('whatsapp_tpl_payment', 'payment_received');

        $this->sendWhatsAppTemplate($phone, $tpl, [[
            'type' => 'body',
            'parameters' => [
                ['type' => 'text', 'text' => $name],
                ['type' => 'text', 'text' => '₹' . number_format($amount, 2)],
                ['type' => 'text', 'text' => $bill->billing_month],
                ['type' => 'text', 'text' => '₹' . $balance],
            ],
        ]]);
    }

    /** Always log to DB regardless of channel config */
    private function log(int $userId, string $subject, string $body, string $type): void
    {
        try {
            \DB::table('notifications_log')->insert([
                'user_id'    => $userId,
                'type'       => $type,
                'subject'    => $subject,
                'body'       => $body,
                'status'     => 'sent',
                'sent_at'    => now(),
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        } catch (\Exception $e) {
            Log::error("Notification log failed: " . $e->getMessage());
        }
    }
}
