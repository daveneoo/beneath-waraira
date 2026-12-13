/**
 * Generic deterministic Finite State Machine (60Hz fixed timestep, zero engine dependencies).
 */
export interface StateHandler<TStateId extends string, TContext> {
  onEnter?: (ctx: TContext, prevState: TStateId | null) => void;
  onUpdate?: (ctx: TContext, dtMs: number, framesInState: number) => void;
  onExit?: (ctx: TContext, nextState: TStateId) => void;
}

export type StateTransitionListener<TStateId extends string> = (
  from: TStateId,
  to: TStateId
) => void;

export class StateMachine<TStateId extends string, TContext> {
  private readonly handlers = new Map<TStateId, StateHandler<TStateId, TContext>>();
  private currentState: TStateId;
  private previousState: TStateId | null = null;
  private framesInState = 0;
  private timeInStateMs = 0;
  private readonly onTransition?: StateTransitionListener<TStateId>;

  constructor(initialState: TStateId, onTransition?: StateTransitionListener<TStateId>) {
    this.currentState = initialState;
    this.onTransition = onTransition;
  }

  public register(id: TStateId, handler: StateHandler<TStateId, TContext>): this {
    this.handlers.set(id, handler);
    return this;
  }

  public start(ctx: TContext): void {
    this.framesInState = 0;
    this.timeInStateMs = 0;
    this.handlers.get(this.currentState)?.onEnter?.(ctx, null);
  }

  public getState(): TStateId {
    return this.currentState;
  }

  public getPreviousState(): TStateId | null {
    return this.previousState;
  }

  public getFramesInState(): number {
    return this.framesInState;
  }

  public getTimeInStateMs(): number {
    return this.timeInStateMs;
  }

  public transitionTo(next: TStateId, ctx: TContext, allowSelf = false): boolean {
    if (next === this.currentState && !allowSelf) {
      return false;
    }
    const prev = this.currentState;
    this.handlers.get(prev)?.onExit?.(ctx, next);
    this.previousState = prev;
    this.currentState = next;
    this.framesInState = 0;
    this.timeInStateMs = 0;
    this.handlers.get(next)?.onEnter?.(ctx, prev);
    this.onTransition?.(prev, next);
    return true;
  }

  public step(ctx: TContext, dtMs: number): void {
    this.framesInState += 1;
    this.timeInStateMs += dtMs;
    this.handlers.get(this.currentState)?.onUpdate?.(ctx, dtMs, this.framesInState);
  }
}
