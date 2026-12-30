////// valDate validator

import { type, check as isDate } from '../validation/isDate';

import { qualifiers, valuePermitted } from '../qualifiers';
import { RtvSuccess } from '../RtvSuccess';
import { RtvError } from '../RtvError';

/**
 * Validator Module: valDate
 * @typedef {Module} rtvref.validator.valDate
 */

const { REQUIRED } = qualifiers;
let impl; // @type {rtvref.impl}

/**
 * [Internal] __FOR UNIT TESTING ONLY:__ The {@link rtvref.impl} instance
 *  configured on this validator.
 * @private
 * @name rtvref.validator.valDate._impl
 * @type {rtvref.impl}
 */
export { impl as _impl };

/**
 * Type: {@link rtvref.types.DATE DATE}
 * @const {string} rtvref.validator.valDate.type
 */
export { type };

/**
 * {@link rtvref.validator.validator_config Configuration Function}
 * @function rtvref.validator.valDate.config
 * @param {rtvref.validator.validator_config_settings} settings Configuration settings.
 */
export const config = function (settings) {
  impl = settings.impl;
};

/**
 * [Internal] Parse a UTC bound without accepting local dates or dates that
 *  JavaScript normalizes to a different day (e.g. February 30).
 * @private
 * @param {*} bound Date argument.
 * @returns {(number|undefined)} Epoch milliseconds for a valid bound.
 */
const _parseBound = function (bound) {
  if (typeof bound === 'string') {
    const time = Date.parse(bound);
    if (!Number.isNaN(time)) {
      const iso = new Date(time).toISOString();
      if (bound === iso || bound === iso.replace(/\.000Z$/, 'Z')) {
        return time;
      }
    }
  }
};

/**
 * {@link rtvref.validator.type_validator Validator} for the
 *  {@link rtvref.types.DATE DATE} type.
 * @function rtvref.validator.valDate.validate
 * @param {*} v Value to validate.
 * @param {string} [q] Validation qualifier. Defaults to
 *  {@link rtvref.qualifiers.REQUIRED REQUIRED}.
 * @param {rtvref.types.DATE_args} [args] Type arguments.
 * @returns {(rtvref.RtvSuccess|rtvref.RtvError)} An `RtvSuccess` if valid; `RtvError` if not.
 */
export const validate = function valDate(v, q = REQUIRED, args) {
  if (valuePermitted(v, q)) {
    return new RtvSuccess({ mvv: v });
  }

  let valid = isDate(v);
  if (valid && args) {
    const time = v.getTime();
    const min = _parseBound(args.min);
    const max = _parseBound(args.max);
    if (min !== undefined) {
      valid = args.minExclusive === true ? time > min : time >= min;
    }
    if (valid && max !== undefined && (min === undefined || max >= min)) {
      valid = args.maxExclusive === true ? time < max : time <= max;
    }
  }

  if (valid) {
    return new RtvSuccess({ mvv: v });
  }

  return new RtvError(
    v,
    impl.toTypeset(type, q, args),
    [],
    impl.toTypeset(type, q, args, true)
  );
};
