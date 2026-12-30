import '../../../src/rtv'; // make sure all validators we might use in typesets get configured
import * as vtu from '../validationTestUtil';
import { types } from '../../../src/lib/types';
import { qualifiers } from '../../../src/lib/qualifiers';
import * as val from '../../../src/lib/validator/valDate';

describe('module: lib/validator/valDate', () => {
  describe('validator', () => {
    // module, and value only
    it('#type', () => {
      expect(val.type).toBe(types.DATE);
    });

    it('succeeds with an RtvSuccess', () => {
      vtu.expectValidatorSuccess(val, new Date());
    });

    it('valid values', () => {
      expect(vtu.testValues(val.type, val.validate).failures).toEqual([]);
    });

    it('other types/values', () => {
      expect(vtu.testOtherValues(val.type, val.validate)).toEqual([]);
    });
  });

  describe('qualifiers', () => {
    describe('rules are supported', () => {
      it('REQUIRED (other than values previously tested)', () => {
        const restrictedValues = vtu.getRestrictedValues(qualifiers.REQUIRED);
        vtu.expectAllToFail(
          val.type,
          val.validate,
          restrictedValues,
          qualifiers.REQUIRED
        );

        const permittedValues = vtu.getPermittedValues(qualifiers.REQUIRED);
        vtu.expectAllToPass(
          val.type,
          val.validate,
          permittedValues,
          qualifiers.REQUIRED
        );
      });

      it('EXPECTED', () => {
        const restrictedValues = vtu.getRestrictedValues(qualifiers.EXPECTED);
        vtu.expectAllToFail(
          val.type,
          val.validate,
          restrictedValues,
          qualifiers.EXPECTED
        );

        const permittedValues = vtu.getPermittedValues(qualifiers.EXPECTED);
        vtu.expectAllToPass(
          val.type,
          val.validate,
          permittedValues,
          qualifiers.EXPECTED
        );
      });

      it('OPTIONAL', () => {
        const restrictedValues = vtu.getRestrictedValues(qualifiers.OPTIONAL);
        vtu.expectAllToFail(
          val.type,
          val.validate,
          restrictedValues,
          qualifiers.OPTIONAL
        );

        const permittedValues = vtu.getPermittedValues(qualifiers.OPTIONAL);
        vtu.expectAllToPass(
          val.type,
          val.validate,
          permittedValues,
          qualifiers.OPTIONAL
        );
      });

      it('TRUTHY', () => {
        const restrictedValues = vtu.getRestrictedValues(qualifiers.TRUTHY);
        vtu.expectAllToFail(
          val.type,
          val.validate,
          restrictedValues,
          qualifiers.TRUTHY
        );

        const permittedValues = vtu.getPermittedValues(qualifiers.TRUTHY);
        vtu.expectAllToPass(
          val.type,
          val.validate,
          permittedValues,
          qualifiers.TRUTHY
        );
      });
    });

    describe('are used in error typesets', () => {
      it('DEFAULT', () => {
        vtu.expectValidatorError(val, 1); // default should be REQUIRED
      });

      it('REQUIRED', () => {
        vtu.expectValidatorError(val, 1, qualifiers.REQUIRED);
      });

      it('EXPECTED', () => {
        vtu.expectValidatorError(val, 1, qualifiers.EXPECTED);
      });

      it('OPTIONAL', () => {
        vtu.expectValidatorError(val, 1, qualifiers.OPTIONAL);
      });

      it('TRUTHY', () => {
        vtu.expectValidatorError(val, 1, qualifiers.TRUTHY);
      });
    });
  });

  describe('date ranges', () => {
    const min = '1970-01-01T00:00:00Z';
    const max = '1970-01-01T00:00:00.002Z';

    it('includes both endpoints by default and keeps arguments in errors', () => {
      const args = { min, max };
      vtu.expectValidatorSuccess(val, new Date(0), undefined, args);
      vtu.expectValidatorSuccess(val, new Date(2), undefined, args);
      vtu.expectValidatorError(val, new Date(-1), qualifiers.EXPECTED, args);
      vtu.expectValidatorError(val, new Date(3), undefined, args);
      vtu.expectValidatorError(val, min, undefined, args);
    });

    it('can exclude either endpoint independently', () => {
      const lower = { min, minExclusive: true };
      const upper = { max, maxExclusive: true };
      vtu.expectValidatorError(val, new Date(0), undefined, lower);
      vtu.expectValidatorError(val, new Date(2), undefined, upper);
      vtu.expectValidatorSuccess(val, new Date(1), undefined, {
        ...lower,
        ...upper,
      });
    });

    it('ignores invalid, non-UTC and reversed bounds', () => {
      vtu.expectValidatorSuccess(val, new Date(3), undefined, {
        min: max,
        max: min,
      });
      vtu.expectValidatorSuccess(val, new Date(0), undefined, {
        min: '1970-02-30T00:00:00Z',
        max: '1969-01-01T00:00:00',
      });
      vtu.expectValidatorSuccess(val, new Date(-1), undefined, {
        min: new Date(0),
        max: 'not a date',
      });
    });

    it('requires a valid instant for a range and respects qualifiers', () => {
      vtu.expectValidatorSuccess(val, new Date(NaN));
      vtu.expectValidatorError(val, new Date(NaN), undefined, { min });
      vtu.expectValidatorSuccess(val, null, qualifiers.EXPECTED, { min });
    });
  });

  // Minimum Viable Value
  describe('mvv', () => {
    vtu.testMvvVerbatimType(val);
  });
});
