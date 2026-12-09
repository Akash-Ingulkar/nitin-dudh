<?php

namespace App\Services;

use App\Models\Bill;
use App\Models\SystemSetting;
use Illuminate\Support\Facades\Mail;

/**
 * Emails a customer a short note about their monthly bill with a link to view the full invoice.
 * Uses the SMTP account from Admin → Settings; without one, Laravel's default mailer is used
 * (on this local setup that is "log": the email is written to storage/logs/laravel.log, not sent).
 */
class InvoiceMailService
{
    private ?string $mode = null;

    public function __construct(private NotificationService $notifications) {}

    /** 'smtp' when real email will be sent, otherwise the name of the fallback mailer (e.g. 'log') */
    public function mode(): string
    {
        if ($this->mode === null) {
            $this->mode = $this->notifications->configureSmtpFromSettings() ? 'smtp' : config('mail.default');
        }
        return $this->mode;
    }

    public function send(Bill $bill): void
    {
        $bill->loadMissing('customer.user');
        $user = $bill->customer?->user;
        if (! $user?->email) {
            throw new \RuntimeException('Customer has no email address.');
        }

        $this->mode();
        $business = SystemSetting::get('company_name') ?: config('app.name');
        $from     = config('mail.from.address');
        $fromName = SystemSetting::get('mail_from_name') ?: $business;
        $month    = now()->parse($bill->billing_month . '-01')->format('F Y');
        $subject  = "Your {$business} bill for {$month}";
        $url      = $bill->publicUrl();

        $html = $this->html($bill, $user->name, $business, $month, $url);
        $text = $this->text($bill, $user->name, $business, $month, $url);

        Mail::html($html, function ($m) use ($user, $subject, $from, $fromName, $text) {
            $m->to($user->email, $user->name)->from($from, $fromName)->subject($subject);
            $m->getSymfonyMessage()->text($text); // plain-text version for mail apps that don't show HTML
        });

        $bill->forceFill(['emailed_at' => now()])->saveQuietly();
    }

    private function money($v): string
    {
        return '₹' . number_format((float) $v, 2);
    }

    private function text(Bill $bill, string $name, string $business, string $month, string $url): string
    {
        $due = $bill->due_date ? $bill->due_date->format('d M Y') : '—';
        return "Dear {$name},\n\nYour {$business} bill for {$month} is ready.\n\n"
            . "Bill amount: {$this->money($bill->total_amount)}\n"
            . ((float) $bill->previous_due != 0 ? "Previous balance: {$this->money($bill->previous_due)}\n" : '')
            . "Balance due: {$this->money($bill->outstanding_balance)}\n"
            . "Due date: {$due}\n\n"
            . "View your full invoice (milk, products and payments):\n{$url}\n\n"
            . "Thank you,\n{$business}";
    }

    private function html(Bill $bill, string $name, string $business, string $month, string $url): string
    {
        $e = fn ($s) => htmlspecialchars((string) $s, ENT_QUOTES, 'UTF-8');
        $due = $bill->due_date ? $bill->due_date->format('d M Y') : '—';
        $rows = [
            ['Milk', $this->money($bill->subtotal)],
        ];
        if ((float) $bill->products_amount > 0) $rows[] = ['Extra products', $this->money($bill->products_amount)];
        if ((float) $bill->adjustments != 0)    $rows[] = ['Adjustment', $this->money($bill->adjustments)];
        if ((float) $bill->previous_due != 0)   $rows[] = ['Previous balance', $this->money($bill->previous_due)];
        if ((float) $bill->paid_amount > 0)     $rows[] = ['Paid', '− ' . $this->money($bill->paid_amount)];
        $rowsHtml = implode('', array_map(fn ($r) =>
            "<tr><td style=\"padding:6px 0;color:#6b5a4e\">{$e($r[0])}</td><td style=\"padding:6px 0;text-align:right;color:#2b1d12\">{$e($r[1])}</td></tr>", $rows));

        return <<<HTML
<!doctype html><html><body style="margin:0;background:#fff8f1;font-family:Segoe UI,Arial,sans-serif">
  <div style="max-width:520px;margin:0 auto;padding:24px 16px">
    <div style="background:#fff;border:1px solid #fde4cc;border-radius:14px;overflow:hidden">
      <div style="background:linear-gradient(135deg,#9a3412,#ea580c);color:#fff;padding:18px 22px">
        <div style="font-size:20px;font-weight:800">{$e($business)}</div>
        <div style="opacity:.85;font-size:13px">Monthly bill · {$e($month)}</div>
      </div>
      <div style="padding:22px">
        <p style="margin:0 0 12px;color:#2b1d12">Dear {$e($name)},</p>
        <p style="margin:0 0 16px;color:#5c4a3e">Your milk bill for <b>{$e($month)}</b> is ready.</p>
        <table style="width:100%;border-collapse:collapse;font-size:14px">{$rowsHtml}
          <tr><td style="padding:10px 0 0;border-top:1px solid #fde4cc;font-weight:800;color:#2b1d12">Balance due</td>
              <td style="padding:10px 0 0;border-top:1px solid #fde4cc;text-align:right;font-weight:800;font-size:18px;color:#c2410c">{$e($this->money($bill->outstanding_balance))}</td></tr>
        </table>
        <p style="margin:8px 0 20px;color:#826a5b;font-size:13px">Due date: {$e($due)}</p>
        <a href="{$e($url)}" style="display:inline-block;background:#ea580c;color:#fff;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:10px">View your invoice</a>
        <p style="margin:16px 0 0;color:#a08a7a;font-size:12px">Or open this link: <a href="{$e($url)}" style="color:#c2410c">{$e($url)}</a></p>
      </div>
    </div>
    <p style="text-align:center;color:#a08a7a;font-size:12px;margin-top:12px">Thank you for choosing {$e($business)}.</p>
  </div>
</body></html>
HTML;
    }
}
