<?php

namespace App\Services;

use App\Models\Bill;
use App\Models\Payment;
use Barryvdh\DomPDF\Facade\Pdf;

class PaymentService
{
    public function generateUpiQrCode(Bill $bill): array
    {
        $upiVpa = config('services.upi.vpa', 'nitindugdhalay@upi');
        $merchantName = config('services.upi.merchant_name', 'Nitin Dugdhalay Milk');
        $amount = $bill->outstanding_balance;

        $upiString = "upi://pay?pa={$upiVpa}&pn=" . urlencode($merchantName) .
            "&am={$amount}&cu=INR&tn=" . urlencode("Bill #{$bill->id} - {$bill->billing_month}");

        // In production, generate actual QR image using endroid/qr-code or similar
        return [
            'upi_string' => $upiString,
            'upi_vpa' => $upiVpa,
            'merchant_name' => $merchantName,
            'amount' => $amount,
            'bill_id' => $bill->id,
            'reference' => "SHIV-{$bill->id}-{$bill->billing_month}",
        ];
    }

    public function generateReceipt(Payment $payment)
    {
        $payment->load(['customer.user', 'bill']);

        $pdf = Pdf::loadView('receipts.payment', ['payment' => $payment]);

        return $pdf->download("receipt-{$payment->id}.pdf");
    }
}
