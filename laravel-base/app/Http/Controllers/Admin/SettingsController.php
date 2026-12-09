<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\SystemSetting;
use App\Services\NotificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class SettingsController extends Controller
{
    /** Return all notification settings grouped */
    public function index(): JsonResponse
    {
        $all = SystemSetting::whereIn('group', ['email', 'sms', 'whatsapp', 'notifications'])
            ->pluck('value', 'key');

        return response()->json([
            'email' => [
                'enabled'        => $all['email_enabled']       ?? '0',
                'host'           => $all['mail_host']           ?? '',
                'port'           => $all['mail_port']           ?? '587',
                'username'       => $all['mail_username']       ?? '',
                'password'       => $all['mail_password']       ?? '',
                'from_address'   => $all['mail_from_address']   ?? '',
                'from_name'      => $all['mail_from_name']      ?? 'Nitin Dugdhalay Milk',
                'encryption'     => $all['mail_encryption']     ?? 'tls',
            ],
            'sms' => [
                'enabled'        => $all['sms_enabled']         ?? '0',
                'provider'       => $all['sms_provider']        ?? 'msg91',
                'auth_key'       => $all['msg91_auth_key']      ?? '',
                'sender_id'      => $all['msg91_sender_id']     ?? 'SHVTRN',
                'template_id'    => $all['msg91_template_id']   ?? '',
            ],
            'whatsapp' => [
                'enabled'         => $all['whatsapp_enabled']         ?? '0',
                'provider'        => $all['whatsapp_provider']        ?? 'meta',
                'access_token'    => $all['whatsapp_access_token']    ?? '',
                'phone_number_id' => $all['whatsapp_phone_number_id'] ?? '',
                'auth_key'        => $all['whatsapp_auth_key']        ?? '',
                'auth_token'      => $all['whatsapp_auth_token']      ?? '',
                'phone'           => $all['whatsapp_phone']           ?? '',
                'tpl_delivery'    => $all['whatsapp_tpl_delivery']    ?? 'delivery_completed',
                'tpl_bill'        => $all['whatsapp_tpl_bill']        ?? 'bill_generated',
                'tpl_reminder'    => $all['whatsapp_tpl_reminder']    ?? 'payment_reminder',
                'tpl_payment'     => $all['whatsapp_tpl_payment']     ?? 'payment_received',
                'tpl_test'        => $all['whatsapp_tpl_test']        ?? 'hello_world1',
            ],
            'notifications' => [
                'delivery_complete'  => $all['notify_delivery_complete']  ?? '1',
                'bill_generated'     => $all['notify_bill_generated']     ?? '1',
                'payment_reminder'   => $all['notify_payment_reminder']   ?? '1',
            ],
            'payment' => [
                'qr_code'  => SystemSetting::get('payment_qr_code'),
                'upi_id'   => SystemSetting::get('payment_upi_id') ?: '',
                'upi_name' => SystemSetting::get('payment_upi_name') ?: '',
            ],
        ]);
    }

    /** Upload/replace the payment QR code (UPI scanner) shown on invoices */
    public function uploadPaymentQr(Request $request): JsonResponse
    {
        $request->validate([
            'qr_code' => 'required|image|max:5120',
        ]);

        $old = SystemSetting::get('payment_qr_code');
        if ($old) {
            Storage::disk('public')->delete($old);
        }

        $path = $request->file('qr_code')->store('payment_qr', 'public');

        SystemSetting::set('payment_qr_code', $path, 'payment');

        return response()->json(['message' => 'Payment QR code updated.', 'qr_code' => $path]);
    }

    /** Remove the payment QR code */
    public function deletePaymentQr(): JsonResponse
    {
        $old = SystemSetting::get('payment_qr_code');
        if ($old) {
            Storage::disk('public')->delete($old);
        }

        SystemSetting::set('payment_qr_code', '', 'payment');

        return response()->json(['message' => 'Payment QR code removed.']);
    }

    /** Public-ish endpoint: returns the payment QR code path for any authenticated user */
    public function paymentQr(): JsonResponse
    {
        $info = SystemSetting::paymentInfo();
        return response()->json([
            'qr_code'  => $info['payment_qr'],
            'upi_id'   => $info['payment_upi_id'],
            'upi_name' => $info['payment_upi_name'],
        ]);
    }

    /** Save settings from all groups */
    public function save(Request $request): JsonResponse
    {
        // Email settings
        if ($request->has('email')) {
            $e = $request->email;
            SystemSetting::bulkSet([
                'email_enabled'      => $e['enabled']      ?? '0',
                'mail_host'          => $e['host']         ?? '',
                'mail_port'          => $e['port']         ?? '587',
                'mail_username'      => $e['username']     ?? '',
                'mail_password'      => $e['password']     ?? '',
                'mail_from_address'  => $e['from_address'] ?? '',
                'mail_from_name'     => $e['from_name']    ?? 'Nitin Dugdhalay Milk',
                'mail_encryption'    => $e['encryption']   ?? 'tls',
            ], 'email');
        }

        // SMS settings
        if ($request->has('sms')) {
            $s = $request->sms;
            SystemSetting::bulkSet([
                'sms_enabled'        => $s['enabled']     ?? '0',
                'sms_provider'       => $s['provider']    ?? 'msg91',
                'msg91_auth_key'     => $s['auth_key']    ?? '',
                'msg91_sender_id'    => $s['sender_id']   ?? 'SHVTRN',
                'msg91_template_id'  => $s['template_id'] ?? '',
            ], 'sms');
        }

        // WhatsApp settings
        if ($request->has('whatsapp')) {
            $w = $request->whatsapp;
            SystemSetting::bulkSet([
                'whatsapp_enabled'         => $w['enabled']         ?? '0',
                'whatsapp_provider'        => $w['provider']        ?? 'meta',
                'whatsapp_access_token'    => $w['access_token']    ?? '',
                'whatsapp_phone_number_id' => $w['phone_number_id'] ?? '',
                'whatsapp_auth_key'        => $w['auth_key']        ?? '',
                'whatsapp_auth_token'      => $w['auth_token']      ?? '',
                'whatsapp_phone'           => $w['phone']           ?? '',
                'whatsapp_tpl_delivery'    => $w['tpl_delivery']    ?? 'delivery_completed',
                'whatsapp_tpl_bill'        => $w['tpl_bill']        ?? 'bill_generated',
                'whatsapp_tpl_reminder'    => $w['tpl_reminder']    ?? 'payment_reminder',
                'whatsapp_tpl_payment'     => $w['tpl_payment']     ?? 'payment_received',
                'whatsapp_tpl_test'        => $w['tpl_test']        ?? 'hello_world1',
            ], 'whatsapp');
        }

        // Notification trigger toggles
        if ($request->has('notifications')) {
            $n = $request->notifications;
            SystemSetting::bulkSet([
                'notify_delivery_complete' => $n['delivery_complete'] ?? '0',
                'notify_bill_generated'    => $n['bill_generated']    ?? '0',
                'notify_payment_reminder'  => $n['payment_reminder']  ?? '0',
            ], 'notifications');
        }

        // UPI ID for the "Pay with Google Pay / PhonePe" buttons on invoices
        if ($request->has('payment')) {
            $request->validate([
                'payment.upi_id'   => ['nullable', 'string', 'max:100', 'regex:/^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$/'],
                'payment.upi_name' => 'nullable|string|max:60',
            ], ['payment.upi_id.regex' => 'Enter a valid UPI ID, for example name@okhdfcbank.']);
            SystemSetting::bulkSet([
                'payment_upi_id'   => trim($request->input('payment.upi_id') ?? ''),
                'payment_upi_name' => trim($request->input('payment.upi_name') ?? ''),
            ], 'payment');
        }

        return response()->json(['message' => 'Settings saved successfully.']);
    }

    /** Test a single notification channel */
    public function test(Request $request): JsonResponse
    {
        $request->validate([
            'channel' => 'required|in:email,sms,whatsapp',
            'target'  => 'required|string',
        ]);

        $channel = $request->channel;
        $target  = $request->target;
        $msg     = 'This is a test notification from Nitin Dugdhalay Milk Delivery System.';

        try {
            $notifier = app(NotificationService::class);

            match ($channel) {
                'email'     => $notifier->sendTestEmail($target, $msg),
                'sms'       => $notifier->sendTestSms($target, $msg),
                'whatsapp'  => $notifier->sendTestWhatsApp($target, $msg),
            };

            return response()->json(['message' => ucfirst($channel) . ' test sent to ' . $target]);
        } catch (\Exception $e) {
            return response()->json(['message' => 'Test failed: ' . $e->getMessage()], 422);
        }
    }
}
