"use client";

import React from "react";
import OrderStepper from "./OrderStepper";
import Step1ServiceSelection from "./steps/Step1ServiceSelection";
import Step2OrderDetails from "./steps/Step2OrderDetails";
import Step3Fulfillment from "./steps/Step3Fulfillment";
import Step4CustomerData from "./steps/Step4CustomerData";
import Step5OrderSummary from "./steps/Step5OrderSummary";
import Step6Payment from "./steps/Step6Payment";
import Step7Confirmation from "./steps/Step7Confirmation";
import { useOrderWizard } from "./OrderWizardContext";

export default function OrderWizard({
  onViewTracking,
}: {
  onViewTracking: (orderNo: string, phone: string) => void;
}) {
  const { currentStep } = useOrderWizard();

  return (
    <div className="max-w-3xl mx-auto">
      {/* Visual Stepper Indicator */}
      <OrderStepper />

      {/* Active Step Panel */}
      <div className="bg-white rounded-2xl border border-[#DCE7F2] p-5 sm:p-8 shadow-[0_4px_20px_-4px_rgba(11,37,69,0.06)]">
        {currentStep === 1 && <Step1ServiceSelection />}
        {currentStep === 2 && <Step2OrderDetails />}
        {currentStep === 3 && <Step3Fulfillment />}
        {currentStep === 4 && <Step4CustomerData />}
        {currentStep === 5 && <Step5OrderSummary />}
        {currentStep === 6 && <Step6Payment />}
        {currentStep === 7 && <Step7Confirmation onViewTracking={onViewTracking} />}
      </div>
    </div>
  );
}
