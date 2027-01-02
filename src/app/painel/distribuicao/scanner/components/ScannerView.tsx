'use client';

import { useState, useTransition } from 'react';
import type { OpenBatchCardData } from '../types';
import { useQrFallbackScanner } from '@/hooks/use-qr-fallback-scanner';
import { useScannerAudio } from '@/hooks/use-scanner-audio';
import { scanSerialAction, removeSerialAction } from '@/modules/equipment/server/stock-scanner-actions';
import { BatchSelectorCard } from './BatchSelectorCard';
import { ScannerCameraFeed } from './ScannerCameraFeed';
import { ScannerLiveProgress } from './ScannerLiveProgress';
import { ScannedSerialsDrawer } from './ScannedSerialsDrawer';
import { ManualSerialInput } from './ManualSerialInput';
import { FeedbackBanner } from './FeedbackBanner';

export function ScannerView({ initialBatches }: { readonly initialBatches: readonly OpenBatchCardData[] }) {
  const [batches, setBatches] = useState(initialBatches);
  const [selectedBatchId, setSelectedBatchId] = useState<string | null>(batches[0]?.id ?? null);
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [isPending, startTransition] = useTransition();
  const { playSuccessBeep, playErrorBeep } = useScannerAudio();

  const activeBatch = batches.find((batch) => batch.id === selectedBatchId) ?? null;
  const isCompleted = Boolean(activeBatch && activeBatch.inventories.length >= activeBatch.expectedQuantity);

  const handleScan = (scannedCode: string) => {
    if (!selectedBatchId || isPending || isCompleted) return;
    const formData = new FormData();
    formData.append('batchId', selectedBatchId);
    formData.append('rawSerial', scannedCode);

    startTransition(async () => {
      const result = await scanSerialAction({ ok: false, message: '' }, formData);
      if (result.ok && result.payload) {
        playSuccessBeep();
        setFeedback({ ok: true, message: result.message });
        const newEntry = { id: crypto.randomUUID(), serialNumber: result.payload.serialNumber, createdAt: new Date() };
        setBatches((prev) => prev.map((batch) => (batch.id === selectedBatchId ? { ...batch, inventories: [newEntry, ...batch.inventories] } : batch)));
      } else {
        playErrorBeep();
        setFeedback({ ok: false, message: result.message });
      }
    });
  };

  const handleRemove = (serialNumber: string) => {
    if (!selectedBatchId || isPending) return;
    const formData = new FormData();
    formData.append('batchId', selectedBatchId);
    formData.append('serialNumber', serialNumber);

    startTransition(async () => {
      const result = await removeSerialAction({ ok: false, message: '' }, formData);
      if (result.ok) {
        setFeedback({ ok: true, message: result.message });
        setBatches((prev) => prev.map((batch) => (batch.id === selectedBatchId ? { ...batch, inventories: batch.inventories.filter((inv) => inv.serialNumber !== serialNumber) } : batch)));
      } else {
        setFeedback({ ok: false, message: result.message });
      }
    });
  };

  const { videoRef, cameraActive, cameraError, hasTorch, torchActive, toggleTorch } = useQrFallbackScanner({
    onDetected: handleScan,
    isPaused: !selectedBatchId || isCompleted,
  });

  return (
    <div className="flex flex-col gap-4 max-w-xl mx-auto pb-10">
      <BatchSelectorCard batches={batches} selectedBatchId={selectedBatchId} onSelectBatch={setSelectedBatchId} />
      {activeBatch && (
        <>
          <ScannerLiveProgress
            batchCode={activeBatch.code}
            productCode={activeBatch.productCode}
            productName={activeBatch.productName}
            registeredCount={activeBatch.inventories.length}
            expectedQuantity={activeBatch.expectedQuantity}
            isCompleted={isCompleted}
          />
          {!isCompleted && (
            <ScannerCameraFeed
              videoRef={videoRef}
              cameraActive={cameraActive}
              cameraError={cameraError}
              hasTorch={hasTorch}
              torchActive={torchActive}
              onToggleTorch={toggleTorch}
            />
          )}
          <FeedbackBanner feedback={feedback} />
          {!isCompleted && <ManualSerialInput onSubmitSerial={handleScan} isPending={isPending} />}
          <ScannedSerialsDrawer serials={activeBatch.inventories} onRemoveSerial={handleRemove} isPending={isPending} />
        </>
      )}
    </div>
  );
}
