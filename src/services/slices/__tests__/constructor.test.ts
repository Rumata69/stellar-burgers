import constructorReducer, {
  addIngredient,
  clearConstructor,
  moveIngredient,
  removeIngredient,
} from '../constructor';
import { bun, filling, sauce } from './fixtures';

import type { TConstructorState } from '@utils-types';

const createFilledState = (): TConstructorState => ({
  bun: { ...bun, id: 'bun-instance' },
  ingredients: [
    { ...filling, id: 'filling-instance' },
    { ...sauce, id: 'sauce-instance' },
  ],
});

describe('Редьюсер burgerConstructor', () => {
  it('возвращает начальное состояние для undefined и неизвестного экшена', () => {
    expect(constructorReducer(undefined, { type: 'UNKNOWN' })).toEqual({
      bun: null,
      ingredients: [],
    });
  });

  it('addIngredient добавляет булку', () => {
    const action = addIngredient(bun);
    const result = constructorReducer(undefined, action);

    expect(result).toEqual({
      bun: { ...bun, id: action.payload.id },
      ingredients: [],
    });
  });

  it('addIngredient добавляет начинку в конец списка', () => {
    const state = createFilledState();
    const action = addIngredient(filling);
    const result = constructorReducer(state, action);

    expect(result).toEqual({
      bun: state.bun,
      ingredients: [...state.ingredients, { ...filling, id: action.payload.id }],
    });
  });

  it('removeIngredient удаляет выбранную начинку по id', () => {
    const state = createFilledState();
    const result = constructorReducer(state, removeIngredient('filling-instance'));

    expect(result).toEqual({
      bun: state.bun,
      ingredients: [state.ingredients[1]],
    });
  });

  it('moveIngredient меняет порядок начинок', () => {
    const state = createFilledState();
    const result = constructorReducer(state, moveIngredient({ from: 0, to: 1 }));

    expect(result).toEqual({
      bun: state.bun,
      ingredients: [state.ingredients[1], state.ingredients[0]],
    });
  });

  it('clearConstructor удаляет булку и все начинки', () => {
    const result = constructorReducer(createFilledState(), clearConstructor());

    expect(result).toEqual({ bun: null, ingredients: [] });
  });
});
