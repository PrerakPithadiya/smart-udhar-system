// Utility functions to handle async operations in components

export const withAsyncHandler = async (
  operation: () => Promise<void>,
  onSuccess?: () => void,
  onError?: (error: any) => void
) => {
  try {
    await operation();
    onSuccess?.();
  } catch (error) {
    console.error('Async operation failed:', error);
    onError?.(error);
  }
};

// Helper to wrap async context functions for use in existing components
export const createAsyncWrapper = (
  asyncFunction: (...args: any[]) => Promise<void>,
  errorHandler?: (error: any) => void
) => {
  return (...args: any[]) => {
    withAsyncHandler(
      () => asyncFunction(...args),
      undefined,
      errorHandler || console.error
    );
  };
};
