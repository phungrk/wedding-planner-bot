export class StartOnboardingWorkflow {
  execute(): { nextStep: string } {
    return {
      nextStep: 'ask-basic-wedding-profile'
    };
  }
}
