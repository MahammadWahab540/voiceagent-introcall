
import React from 'react';
import { Stage } from '../types';
import { CheckIcon } from './Icons';

interface StepperProps {
  stages: Stage[];
  currentStageIndex: number;
}

const Stepper: React.FC<StepperProps> = ({ stages, currentStageIndex }) => {
  return (
    <div className="w-full px-4 sm:px-8 py-4">
      <div className="flex items-center justify-between">
        {stages.map((stage, index) => {
          const isCompleted = index < currentStageIndex;
          const isActive = index === currentStageIndex;

          return (
            <React.Fragment key={stage.id}>
              <div className="flex flex-col items-center text-center">
                <div
                  className={`flex items-center justify-center w-8 h-8 sm:w-10 sm:h-10 rounded-full transition-all duration-300 ${
                    isCompleted ? 'bg-green-500' : isActive ? 'bg-blue-600 ring-4 ring-blue-500/50' : 'bg-gray-700'
                  }`}
                >
                  {isCompleted ? (
                    <CheckIcon className="w-5 h-5 text-white" />
                  ) : (
                    <span className="font-bold text-white text-sm sm:text-base">{stage.id}</span>
                  )}
                </div>
                <p className={`mt-2 text-xs sm:text-sm transition-colors duration-300 ${isActive ? 'text-blue-400 font-semibold' : 'text-gray-400'}`}>
                  {stage.name}
                </p>
              </div>
              {index < stages.length - 1 && (
                <div
                  className={`flex-1 h-1 mx-2 rounded-full transition-colors duration-500 ${isCompleted ? 'bg-green-500' : 'bg-gray-700'}`}
                ></div>
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};

export default Stepper;
