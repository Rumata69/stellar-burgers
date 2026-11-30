import ingredientsReducer, { loadIngredients } from '../ingredients';
import { bun, filling } from './fixtures';

describe('Редьюсер ingredients', () => {
  const initialState = {
    items: [],
    loading: false,
    loaded: false,
    error: null,
  };

  it('возвращает начальное состояние для undefined и неизвестного экшена', () => {
    expect(ingredientsReducer(undefined, { type: 'UNKNOWN' })).toEqual(initialState);
  });

  it('pending включает загрузку и очищает ошибку', () => {
    const state = { ...initialState, error: 'Предыдущая ошибка' };
    const result = ingredientsReducer(state, loadIngredients.pending('request-1'));

    expect(result).toEqual({ ...initialState, loading: true });
  });

  it('fulfilled сохраняет ингредиенты и завершает загрузку', () => {
    const state = { ...initialState, loading: true };
    const items = [bun, filling];
    const result = ingredientsReducer(
      state,
      loadIngredients.fulfilled(items, 'request-1')
    );

    expect(result).toEqual({ items, loading: false, loaded: true, error: null });
  });

  it('rejected сохраняет сообщение ошибки и выключает загрузку', () => {
    const state = { ...initialState, loading: true };
    const result = ingredientsReducer(
      state,
      loadIngredients.rejected(new Error('Сервер недоступен'), 'request-1')
    );

    expect(result).toEqual({ ...initialState, error: 'Сервер недоступен' });
  });
});
