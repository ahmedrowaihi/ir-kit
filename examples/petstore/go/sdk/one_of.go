package petstore

import (
	"bytes"
	"encoding/json"
	"errors"
	"reflect"
)

// oneOfVariant is one branch of a generated oneOf type. Target points
// at the branch's field; Tag is its discriminator value, if any.
type oneOfVariant struct {
	Tag    string
	Target any
}

// marshalOneOf encodes the first set branch, or null when none is set.
func marshalOneOf(branches ...any) ([]byte, error) {
	for _, b := range branches {
		if v := reflect.ValueOf(b); v.IsValid() && !v.IsNil() {
			return json.Marshal(b)
		}
	}
	return []byte("null"), nil
}

// unmarshalOneOf decodes data into the branch its discriminator names,
// or else into the first branch that decodes without unknown fields,
// or failing that the first branch that decodes at all.
func unmarshalOneOf(data []byte, discriminator string, variants []oneOfVariant) error {
	if discriminator != "" {
		var probe map[string]json.RawMessage
		if json.Unmarshal(data, &probe) == nil {
			var tag string
			if raw, ok := probe[discriminator]; ok && json.Unmarshal(raw, &tag) == nil {
				for _, v := range variants {
					if v.Tag != "" && v.Tag == tag {
						return decodeOneOfBranch(data, v.Target, false)
					}
				}
			}
		}
	}
	for _, v := range variants {
		if decodeOneOfBranch(data, v.Target, true) == nil {
			return nil
		}
	}
	for _, v := range variants {
		if decodeOneOfBranch(data, v.Target, false) == nil {
			return nil
		}
	}
	return errors.New("value matches none of the oneOf branches")
}

func decodeOneOfBranch(data []byte, target any, strict bool) error {
	field := reflect.ValueOf(target).Elem()
	fresh := reflect.New(field.Type())
	dec := json.NewDecoder(bytes.NewReader(data))
	if strict {
		dec.DisallowUnknownFields()
	}
	if err := dec.Decode(fresh.Interface()); err != nil {
		return err
	}
	field.Set(fresh.Elem())
	return nil
}
