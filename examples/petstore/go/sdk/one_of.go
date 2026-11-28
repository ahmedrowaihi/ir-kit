package petstore

import (
	"encoding/json"
	"errors"
	"reflect"
	"strings"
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
// or else into the first branch whose required fields are all present.
func unmarshalOneOf(data []byte, discriminator string, variants []oneOfVariant) error {
	var probe map[string]json.RawMessage
	isObject := json.Unmarshal(data, &probe) == nil
	if discriminator != "" && isObject {
		var tag string
		if raw, ok := probe[discriminator]; ok && json.Unmarshal(raw, &tag) == nil {
			for _, v := range variants {
				if v.Tag != "" && v.Tag == tag {
					return decodeOneOfBranch(data, v.Target)
				}
			}
		}
	}
	for _, v := range variants {
		if isObject && !hasRequiredFields(probe, v.Target) {
			continue
		}
		if decodeOneOfBranch(data, v.Target) == nil {
			return nil
		}
	}
	return errors.New("value matches none of the oneOf branches")
}

// hasRequiredFields reports whether probe has every field of target's
// struct that its JSON tag does not mark omitempty.
func hasRequiredFields(probe map[string]json.RawMessage, target any) bool {
	t := reflect.TypeOf(target).Elem()
	for t.Kind() == reflect.Pointer {
		t = t.Elem()
	}
	if t.Kind() != reflect.Struct {
		return true
	}
	for i := 0; i < t.NumField(); i++ {
		name, opts, _ := strings.Cut(t.Field(i).Tag.Get("json"), ",")
		if name == "" || name == "-" || strings.Contains(opts, "omitempty") {
			continue
		}
		if _, ok := probe[name]; !ok {
			return false
		}
	}
	return true
}

func decodeOneOfBranch(data []byte, target any) error {
	field := reflect.ValueOf(target).Elem()
	fresh := reflect.New(field.Type())
	if err := json.Unmarshal(data, fresh.Interface()); err != nil {
		return err
	}
	field.Set(fresh.Elem())
	return nil
}
